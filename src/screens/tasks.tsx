import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/backdrop';
import { BottomNav, NavTab } from '@/components/bottom-nav';
import { Icon, IconName } from '@/components/icon';
import { ScreenHeader } from '@/components/screen-header';
import { Text } from '@/components/text';
import { CardShadow, Palette } from '@/constants/design';
import { useRemoteData } from '@/hooks/use-remote-data';
import { categoryApi, plannerApi, taskApi } from '@/services/api';
import { useAuth, useRequireAuth } from '@/services/auth';
import { Category, extractCategories, extractTasks, parseApiDate, Task, TaskPriority } from '@/types';

const FILTERS = ['All', 'To do', 'In Progress', 'Completed'] as const;
type Filter = (typeof FILTERS)[number];

const CATEGORY_COLORS = [Palette.chipPink, Palette.chipLavender, Palette.chipPeach, Palette.chipYellow];
const CATEGORY_ICONS: IconName[] = ['briefcase', 'userOctagon', 'bookOrange', 'bookYellow'];

const PRIORITY_STYLE: Record<TaskPriority, { bg: string; text: string; label: string }> = {
  high: { bg: '#FDECEC', text: Palette.danger, label: 'High' },
  medium: { bg: Palette.statusProgressBg, text: Palette.statusProgressText, label: 'Medium' },
  low: { bg: Palette.statusTodoBg, text: Palette.statusTodoText, label: 'Low' },
};

function toISODate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function startOfWeek(d: Date) {
  const s = new Date(d);
  s.setDate(d.getDate() - d.getDay());
  s.setHours(0, 0, 0, 0);
  return s;
}

function formatDue(due?: string | null) {
  const date = parseApiDate(due);
  if (!date || !due) return 'No date';
  const hasTime = /T\d{2}:\d{2}/.test(due) || due.includes(' ');
  if (hasTime) {
    return date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return date.toLocaleDateString([], { day: 'numeric', month: 'short' });
}

function useWeekDays(selectedISO: string) {
  return useMemo(() => {
    const base = startOfWeek(new Date());
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      const iso = toISODate(d);
      return {
        iso,
        day: String(d.getDate()),
        weekday: d.toLocaleDateString([], { weekday: 'short' }),
        month: d.toLocaleDateString([], { month: 'short' }),
        selected: iso === selectedISO,
        isToday: iso === toISODate(new Date()),
      };
    });
  }, [selectedISO]);
}

function matchesFilter(task: Task, filter: Filter) {
  switch (filter) {
    case 'All':
      return true;
    case 'To do':
      return !task.is_completed;
    case 'In Progress':
      return !task.is_completed && task.priority !== 'low';
    case 'Completed':
      return task.is_completed;
  }
}

function TaskCard({
  task,
  category,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  category?: Category;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const chip = task.is_completed
    ? { bg: Palette.statusDoneBg, text: Palette.statusDoneText, label: 'Done' }
    : PRIORITY_STYLE[task.priority];
  const catName = category?.name ?? task.category_name ?? 'General';
  const catIndex = [...catName].reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % CATEGORY_COLORS.length;
  return (
    <View style={[styles.taskCard, CardShadow]}>
      <View style={styles.taskTopRow}>
        <Pressable onPress={onToggle} hitSlop={10} style={styles.checkbox}>
          <View style={[styles.checkboxInner, task.is_completed && styles.checkboxDone]}>
            {task.is_completed && <Text size={10} color={Palette.white} weight="semiBold">✓</Text>}
          </View>
        </Pressable>
        <Text size={11} color={Palette.textSecondary} lineHeight={14} style={{ flex: 1 }} numberOfLines={1}>
          {catName}
        </Text>
        <View style={[styles.taskIconChip, { backgroundColor: CATEGORY_COLORS[catIndex % CATEGORY_COLORS.length] }]}>
          <Icon name={CATEGORY_ICONS[catIndex % CATEGORY_ICONS.length]} size={14} />
        </View>
      </View>
      <Text size={14} color={task.is_completed ? Palette.textSecondary : Palette.textPrimary} lineHeight={18} style={{ marginTop: 8 }} numberOfLines={2}>
        {task.title}
      </Text>
      <View style={styles.timeRow}>
        <Icon name="time" size={14} />
        <Text size={11} color={Palette.primaryLight} lineHeight={14} style={{ marginLeft: 6 }}>
          {formatDue(task.due_date)}
        </Text>
      </View>
      <View style={styles.taskButtons}>
        <Pressable style={({ pressed }) => [styles.taskButton, styles.editButton, pressed && { opacity: 0.85 }]} onPress={onEdit}>
          <Text weight="semiBold" size={19} color={Palette.white} lineHeight={24}>
            Edit
          </Text>
        </Pressable>
        <Pressable style={({ pressed }) => [styles.taskButton, styles.deleteButton, pressed && { opacity: 0.85 }]} onPress={onDelete}>
          <Text weight="semiBold" size={19} color={Palette.white} lineHeight={24}>
            Delete
          </Text>
        </Pressable>
      </View>
      <View style={[styles.statusChip, { backgroundColor: chip.bg }]}>
        <Text size={9} color={chip.text} lineHeight={11}>
          {chip.label}
        </Text>
      </View>
    </View>
  );
}

function DeleteDialog({ visible, onCancel, onConfirm }: { visible: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalRoot}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
        <Svg width={310} height={20} style={styles.glow} pointerEvents="none">
          <Defs>
            <RadialGradient id="dg1" cx="50%" cy="50%" r="50%">
              <Stop offset="0%" stopColor={Palette.primary} stopOpacity={0.5} />
              <Stop offset="100%" stopColor={Palette.primary} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Ellipse cx={155} cy={6} rx={155} ry={6} fill="url(#dg1)" />
        </Svg>
        <View style={styles.dialog}>
          <Text weight="semiBold" size={20} color={Palette.black} lineHeight={25} style={styles.dialogTitle}>
            Are You Sure ?
          </Text>
          <View style={styles.dialogButtons}>
            <Pressable style={({ pressed }) => [styles.dialogButton, styles.dialogYes, pressed && { opacity: 0.85 }]} onPress={onConfirm}>
              <Text weight="semiBold" size={19} color={Palette.white} lineHeight={24}>
                Yes
              </Text>
            </Pressable>
            <Pressable style={({ pressed }) => [styles.dialogButton, styles.dialogNo, pressed && { opacity: 0.85 }]} onPress={onCancel}>
              <Text weight="semiBold" size={19} color={Palette.white} lineHeight={24}>
                No
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

export default function TasksScreen() {
  const { logout } = useAuth();
  const { ready } = useRequireAuth();
  const params = useLocalSearchParams<{ category?: string }>();
  const categoryFilter = params.category ?? null;

  const [selectedISO, setSelectedISO] = useState(toISODate(new Date()));
  const [filter, setFilter] = useState<Filter>('All');
  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const days = useWeekDays(selectedISO);
  const categories = useRemoteData(async () => extractCategories(await categoryApi.list()));
  const allTasks = useRemoteData(async () => extractTasks(await taskApi.list()));
  const dayPlan = useRemoteData(async () => {
    try {
      const res = await plannerApi.daily(selectedISO);
      const tasks = extractTasks(res?.tasks ?? res?.day?.tasks ?? res);
      if (tasks.length > 0) return tasks;
    } catch {
      // fall back to filtering the full task list below
    }
    return null;
  });
  const completed = useRemoteData(async () =>
    filter === 'Completed' ? extractTasks(await taskApi.completed()) : []
  );

  // refetch the daily planner whenever the selected day changes
  useEffect(() => {
    dayPlan.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedISO]);

  // lazily load completed tasks when that filter is opened
  useEffect(() => {
    if (filter === 'Completed') completed.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter]);

  const refreshAll = useCallback(async () => {
    await Promise.all([allTasks.refresh(), dayPlan.refresh(), categories.refresh()]);
    if (filter === 'Completed') await completed.refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filter, selectedISO]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    (categories.data ?? []).forEach(c => map.set(String(c.id), c));
    return map;
  }, [categories.data]);

  const dayTasks = useMemo(() => {
    if (dayPlan.data && dayPlan.data.length > 0) return dayPlan.data;
    return (allTasks.data ?? []).filter(t => {
      const d = parseApiDate(t.due_date);
      return !!d && toISODate(d) === selectedISO;
    });
  }, [dayPlan.data, allTasks.data, selectedISO]);

  const visible = useMemo(() => {
    const baseTasks = filter === 'Completed' ? (completed.data ?? []) : dayTasks;
    return baseTasks.filter(t => {
      if (categoryFilter && String(t.category_id) !== categoryFilter) return false;
      return matchesFilter(t, filter);
    });
  }, [filter, completed.data, dayTasks, categoryFilter]);

  const navigate = (tab: NavTab) => {
    if (tab === 'home') router.push('/home');
    else if (tab === 'calendar') return;
    else if (tab === 'add') router.push('/add-project');
    else if (tab === 'document') router.push('/completed');
    else if (tab === 'profile') logout();
  };

  const toggleTask = async (task: Task) => {
    setActionError(null);
    try {
      if (task.is_completed) await taskApi.undo(task.id);
      else await taskApi.complete(task.id);
      await refreshAll();
    } catch (e: any) {
      setActionError(e?.message ?? 'Could not update task');
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setActionError(null);
    try {
      await taskApi.remove(deleteTarget.id);
      setDeleteTarget(null);
      await refreshAll();
    } catch (e: any) {
      setActionError(e?.message ?? 'Could not delete task');
      setDeleteTarget(null);
    }
  };

  const loading = allTasks.loading || dayPlan.loading || (filter === 'Completed' && completed.loading);
  const remoteError = allTasks.error ?? dayPlan.error ?? completed.error;

  if (!ready) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <Backdrop variant="app" />
      <View style={styles.midGlow} pointerEvents="none" />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Today’s Tasks" onBack={() => router.back()} />

        {categoryFilter && (
          <Pressable onPress={() => router.setParams({ category: '' })} style={styles.categoryBanner}>
            <Text size={12} color={Palette.primary} weight="semiBold">
              Filtered by category — tap to clear
            </Text>
          </Pressable>
        )}

        {/* week strip */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.weekRow}>
          {days.map(d => (
            <Pressable
              key={d.iso}
              onPress={() => setSelectedISO(d.iso)}
              style={[styles.dayCard, d.selected && styles.dayCardSelected, !d.selected && CardShadow]}
            >
              <Text size={11} color={d.selected ? Palette.white : Palette.textPrimary} lineHeight={14}>
                {d.month}
              </Text>
              <Text weight="semiBold" size={19} color={d.selected ? Palette.white : Palette.textPrimary} lineHeight={24} style={{ marginTop: 6 }}>
                {d.day}
              </Text>
              <Text size={11} color={d.selected ? Palette.white : Palette.textPrimary} lineHeight={14} style={{ marginTop: 8 }}>
                {d.weekday}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
          {FILTERS.map(f => {
            const active = filter === f;
            return (
              <Pressable
                key={f}
                onPress={() => setFilter(f)}
                style={[styles.filterChip, active ? styles.filterActive : styles.filterInactive]}
              >
                <Text weight={active ? 'semiBold' : 'regular'} size={14} color={active ? Palette.white : Palette.primary} lineHeight={18}>
                  {f}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* tasks */}
        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={Palette.primary} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.taskList} showsVerticalScrollIndicator={false}>
            {(actionError ?? remoteError) && (
              <Text size={13} color={Palette.danger} style={{ marginBottom: 8 }}>
                {actionError ?? remoteError}
              </Text>
            )}
            {visible.map(task => (
              <TaskCard
                key={String(task.id)}
                task={task}
                category={task.category_id ? categoryMap.get(String(task.category_id)) : undefined}
                onToggle={() => toggleTask(task)}
                onEdit={() => router.push({ pathname: '/edit-project', params: { id: String(task.id) } })}
                onDelete={() => setDeleteTarget(task)}
              />
            ))}
            {!loading && visible.length === 0 && (
              <View style={styles.centerState}>
                <Text size={14} color={Palette.textSecondary}>
                  {filter === 'Completed' ? 'No completed tasks yet.' : 'No tasks for this day — tap + to add one.'}
                </Text>
              </View>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
      <BottomNav active="calendar" onNavigate={navigate} />
      <DeleteDialog visible={!!deleteTarget} onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.white,
  },
  safe: {
    flex: 1,
  },
  midGlow: {
    position: 'absolute',
    left: 40,
    top: 400,
    width: 310,
    height: 6,
    borderRadius: 3,
    backgroundColor: Palette.primary,
    opacity: 0.25,
  },
  categoryBanner: {
    alignSelf: 'center',
    marginTop: 8,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: Palette.primarySoft,
  },
  weekRow: {
    gap: 12,
    paddingHorizontal: 22,
    paddingVertical: 16,
  },
  dayCard: {
    width: 64,
    height: 84,
    borderRadius: 15,
    backgroundColor: Palette.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCardSelected: {
    backgroundColor: Palette.primary,
  },
  filterRow: {
    gap: 12,
    paddingHorizontal: 22,
  },
  filterChip: {
    height: 34,
    borderRadius: 9,
    paddingHorizontal: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterActive: {
    backgroundColor: Palette.primary,
  },
  filterInactive: {
    backgroundColor: Palette.primarySoft,
  },
  taskList: {
    paddingHorizontal: 22,
    paddingTop: 28,
    gap: 21,
    paddingBottom: 120,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  taskCard: {
    minHeight: 158,
    borderRadius: 15,
    backgroundColor: Palette.white,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
  },
  taskTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  checkbox: {
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxInner: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 1.5,
    borderColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: {
    backgroundColor: Palette.primary,
    borderColor: Palette.primary,
  },
  taskIconChip: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  taskButtons: {
    flexDirection: 'row',
    gap: 23,
    marginTop: 19,
  },
  taskButton: {
    flex: 1,
    height: 43,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editButton: {
    backgroundColor: Palette.primary,
  },
  deleteButton: {
    backgroundColor: Palette.danger,
  },
  statusChip: {
    position: 'absolute',
    right: 16,
    top: 64,
    height: 14,
    borderRadius: 7,
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalRoot: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glow: {
    position: 'absolute',
    top: '52%',
  },
  dialog: {
    width: 299,
    height: 118,
    borderRadius: 15,
    backgroundColor: Palette.white,
    alignItems: 'center',
    paddingTop: 19,
    ...CardShadow,
  },
  dialogTitle: {
    textAlign: 'center',
  },
  dialogButtons: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 20,
  },
  dialogButton: {
    width: 131,
    height: 48,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dialogYes: {
    backgroundColor: Palette.danger,
  },
  dialogNo: {
    backgroundColor: Palette.primary,
  },
});
