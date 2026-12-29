import DateTimePicker from '@react-native-community/datetimepicker';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { CardShadow, Palette } from '@/constants/design';
import { useRemoteData } from '@/hooks/use-remote-data';
import { categoryApi, taskApi } from '@/services/api';
import { Category, extractCategories, normalizePriority, parseApiDate, Task, TaskPriority } from '@/types';

const PRIORITIES: { key: TaskPriority; label: string; color: string }[] = [
  { key: 'low', label: 'Low', color: Palette.statusTodoText },
  { key: 'medium', label: 'Medium', color: Palette.statusProgressText },
  { key: 'high', label: 'High', color: Palette.danger },
];

function toISODateLocal(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDate(d?: Date | null) {
  if (!d) return 'Select date';
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

function FieldCard({
  label,
  value,
  children,
  accent,
  leadingIcon,
  minHeight,
  onPress,
}: {
  label: string;
  value?: string;
  children?: ReactNode;
  accent?: boolean;
  leadingIcon?: boolean;
  minHeight?: number;
  onPress?: () => void;
}) {
  const inner = (
    <View style={[styles.card, accent && styles.cardAccent, !accent && CardShadow, minHeight ? { minHeight } : null]}>
      <View style={[styles.cardText, leadingIcon && { marginLeft: 36 }]}>
        <Text size={9} color={accent ? 'rgba(255,255,255,0.75)' : Palette.textSecondary} lineHeight={11}>
          {label}
        </Text>
        {value !== undefined && (
          <Text size={14} color={accent ? Palette.white : Palette.textPrimary} lineHeight={18} style={{ marginTop: 5 }} numberOfLines={1}>
            {value}
          </Text>
        )}
      </View>
      {children}
      {onPress && <Icon name="arrowDown" size={24} style={styles.chevron} />}
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.85 }}>
      {inner}
    </Pressable>
  ) : (
    inner
  );
}

type Props = {
  mode: 'add' | 'edit';
  taskId?: string;
  onSaved?: () => void;
  onDeleted?: () => void;
};

export function TaskForm({ mode, taskId, onSaved, onDeleted }: Props) {
  const isEdit = mode === 'edit';
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState<Date | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [loadingTask, setLoadingTask] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pickerFor, setPickerFor] = useState<'due' | 'start' | null>(null);
  const [categoryModal, setCategoryModal] = useState(false);
  const [newCategoryModal, setNewCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [creatingCategory, setCreatingCategory] = useState(false);

  const categories = useRemoteData(async () => extractCategories(await categoryApi.list()));

  useEffect(() => {
    if (!isEdit || !taskId) return;
    (async () => {
      try {
        const raw = await taskApi.get(taskId);
        const t: Task = {
          id: raw.id,
          title: raw.title ?? raw.name ?? '',
          description: raw.description ?? '',
          priority: normalizePriority(raw.priority),
          due_date: raw.due_date ?? raw.deadline ?? null,
          is_completed: Boolean(raw.is_completed ?? raw.completed),
          category_id: raw.category_id ?? raw.category?.id ?? null,
        };
        setTitle(t.title);
        setDescription(t.description ?? '');
        setPriority(t.priority);
        setCategoryId(t.category_id != null ? String(t.category_id) : null);
        const due = parseApiDate(t.due_date);
        if (due) setDueDate(due);
      } catch (e: any) {
        setError(e?.message ?? 'Could not load task');
      } finally {
        setLoadingTask(false);
      }
    })();
  }, [isEdit, taskId]);

  const cats: Category[] = useMemo(() => categories.data ?? [], [categories.data]);
  const selectedCategory = useMemo(
    () => cats.find(c => String(c.id) === categoryId) ?? null,
    [cats, categoryId]
  );

  const save = async () => {
    if (!title.trim()) {
      setError('Please enter a task title');
      return;
    }
    if (!dueDate) {
      setError('Please choose a due date — every task needs a deadline');
      return;
    }
    setSaving(true);
    setError(null);
    const payload = {
      title: title.trim(),
      description: description.trim() || undefined,
      priority,
      due_date: toISODateLocal(dueDate),
      category_id: categoryId,
    };
    try {
      if (isEdit && taskId) await taskApi.update(taskId, payload);
      else await taskApi.create(payload);
      onSaved?.();
    } catch (e: any) {
      setError(e?.message ?? 'Could not save task');
    } finally {
      setSaving(false);
    }
  };

  const remove = () => {
    if (!taskId) return;
    Alert.alert('Delete task', 'Are you sure you want to delete this task?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setSaving(true);
          setError(null);
          try {
            await taskApi.remove(taskId);
            onDeleted?.();
          } catch (e: any) {
            setError(e?.message ?? 'Could not delete task');
            setSaving(false);
          }
        },
      },
    ]);
  };

  const createCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return;
    setCreatingCategory(true);
    try {
      const res = await categoryApi.create({ name });
      const id = res?.id ?? res?.category?.id;
      await categories.refresh();
      if (id != null) setCategoryId(String(id));
      setNewCategoryModal(false);
      setNewCategoryName('');
    } catch (e: any) {
      setError(e?.message ?? 'Could not create category');
    } finally {
      setCreatingCategory(false);
    }
  };

  if (loadingTask) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Palette.primary} />
      </View>
    );
  }

  return (
    <View style={styles.body}>
      <ScrollView contentContainerStyle={{ gap: 24 }} showsVerticalScrollIndicator={false}>
        {/* task group / category */}
        <FieldCard
          label="Task Group"
          value={selectedCategory?.name ?? 'No category'}
          leadingIcon
          onPress={() => setCategoryModal(true)}
        >
          <View style={[styles.iconChip, { backgroundColor: Palette.chipPink }]}>
            <Icon name="briefcase" size={14} />
          </View>
        </FieldCard>

        {/* title */}
        <FieldCard label="Task Title">
          <TextInput
            style={styles.nameInput}
            value={title}
            onChangeText={setTitle}
            placeholder="e.g. Finish chapter 5 problems"
            placeholderTextColor={Palette.textMuted}
          />
        </FieldCard>

        {/* description */}
        <FieldCard label="Description" minHeight={110}>
          <TextInput
            style={styles.descInput}
            value={description}
            onChangeText={setDescription}
            multiline
            placeholder="Description"
            placeholderTextColor={Palette.textMuted}
            textAlignVertical="top"
          />
        </FieldCard>

        {/* priority */}
        <FieldCard label="Priority">
          <View style={styles.priorityRow}>
            {PRIORITIES.map(p => {
              const active = priority === p.key;
              return (
                <Pressable
                  key={p.key}
                  onPress={() => setPriority(p.key)}
                  style={[styles.priorityChip, active && { backgroundColor: Palette.primary }]}
                >
                  <Text size={12} weight={active ? 'semiBold' : 'regular'} color={active ? Palette.white : p.color}>
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </FieldCard>

        {/* dates */}
        <FieldCard label="Due Date" value={formatDate(dueDate)} leadingIcon onPress={() => setPickerFor('due')}>
          <Icon name="calendar" size={24} style={styles.leftIcon} />
        </FieldCard>
        <FieldCard label="Start Date" value={formatDate(startDate)} leadingIcon onPress={() => setPickerFor('start')}>
          <Icon name="calendar" size={24} style={styles.leftIcon} />
        </FieldCard>

        {error && (
          <Text size={13} color={Palette.danger} style={styles.errorText}>
            {error}
          </Text>
        )}
      </ScrollView>

      {/* actions */}
      <View style={styles.actions}>
        {isEdit && (
          <Pressable
            style={({ pressed }) => [styles.actionButton, styles.deleteButton, pressed && { opacity: 0.85 }]}
            onPress={remove}
            disabled={saving}
          >
            <Text weight="semiBold" size={19} color={Palette.white} lineHeight={24}>
              Delete
            </Text>
          </Pressable>
        )}
        <Pressable
          style={({ pressed }) => [styles.actionButton, styles.saveButton, pressed && { opacity: 0.85 }, saving && { opacity: 0.6 }]}
          onPress={save}
          disabled={saving}
        >
          <Text weight="semiBold" size={19} color={Palette.white} lineHeight={24}>
            {saving ? 'Saving…' : isEdit ? 'Save' : 'Add Task'}
          </Text>
        </Pressable>
      </View>

      {/* native date pickers (hidden on web, where a text fallback is used) */}
      {Platform.OS !== 'web' && pickerFor && (
        <DateTimePicker
          value={pickerFor === 'due' ? (dueDate ?? new Date()) : (startDate ?? new Date())}
          mode="date"
          display="default"
          onChange={(event, date) => {
            setPickerFor(null);
            if (event.type === 'set' && date) {
              if (pickerFor === 'due') setDueDate(date);
              else setStartDate(date);
            }
          }}
        />
      )}
      {Platform.OS === 'web' && pickerFor && (
        <WebDateInput
          initial={pickerFor === 'due' ? dueDate : startDate}
          onSubmit={d => {
            if (pickerFor === 'due') setDueDate(d);
            else setStartDate(d);
            setPickerFor(null);
          }}
          onCancel={() => setPickerFor(null)}
        />
      )}

      {/* category picker modal */}
      <Modal visible={categoryModal} transparent animationType="fade" onRequestClose={() => setCategoryModal(false)}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setCategoryModal(false)} />
          <View style={styles.sheet}>
            <Text weight="semiBold" size={18} color={Palette.textPrimary} style={{ marginBottom: 12 }}>
              Task Group
            </Text>
            <ScrollView style={{ maxHeight: 320 }}>
              {categories.error && (
                <Text size={12} color={Palette.danger} style={{ paddingVertical: 8 }}>
                  {categories.error}
                </Text>
              )}
              <Pressable style={styles.sheetRow} onPress={() => { setCategoryId(null); setCategoryModal(false); }}>
                <Text size={15} color={Palette.textSecondary}>No category</Text>
                {!categoryId && <Text size={15} color={Palette.primary} weight="semiBold">✓</Text>}
              </Pressable>
              {cats.map(c => (
                <Pressable
                  key={String(c.id)}
                  style={styles.sheetRow}
                  onPress={() => { setCategoryId(String(c.id)); setCategoryModal(false); }}
                >
                  <Text size={15} color={Palette.textPrimary}>{c.name}</Text>
                  {String(c.id) === categoryId && <Text size={15} color={Palette.primary} weight="semiBold">✓</Text>}
                </Pressable>
              ))}
            </ScrollView>
            <Pressable style={[styles.sheetRow, { marginTop: 8 }]} onPress={() => { setCategoryModal(false); setNewCategoryModal(true); }}>
              <Text size={15} color={Palette.primary} weight="semiBold">+ New category</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* new category modal */}
      <Modal visible={newCategoryModal} transparent animationType="fade" onRequestClose={() => setNewCategoryModal(false)}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setNewCategoryModal(false)} />
          <View style={[styles.sheet, { padding: 20 }]}>
            <Text weight="semiBold" size={18} color={Palette.textPrimary} style={{ marginBottom: 12 }}>
              New Category
            </Text>
            <TextInput
              style={styles.sheetInput}
              value={newCategoryName}
              onChangeText={setNewCategoryName}
              placeholder="Category name"
              placeholderTextColor={Palette.textMuted}
              autoFocus
            />
            {error && (
              <Text size={12} color={Palette.danger} style={{ marginTop: 8 }}>
                {error}
              </Text>
            )}
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
              <Pressable style={[styles.miniBtn, { backgroundColor: Palette.primarySoft }]} onPress={() => setNewCategoryModal(false)}>
                <Text weight="semiBold" size={15} color={Palette.primary}>Cancel</Text>
              </Pressable>
              <Pressable style={[styles.miniBtn, { backgroundColor: Palette.primary, flex: 1 }]} onPress={createCategory} disabled={creatingCategory}>
                <Text weight="semiBold" size={15} color={Palette.white}>{creatingCategory ? 'Adding…' : 'Add'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function WebDateInput({ initial, onSubmit, onCancel }: { initial: Date | null; onSubmit: (d: Date | null) => void; onCancel: () => void }) {
  const [text, setText] = useState(initial ? toISODateLocal(initial) : '');
  return (
    <Modal visible transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.modalRoot}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onCancel} />
        <View style={[styles.sheet, { padding: 20 }]}>
          <Text weight="semiBold" size={16} color={Palette.textPrimary} style={{ marginBottom: 10 }}>Due date (YYYY-MM-DD)</Text>
          <TextInput style={styles.sheetInput} value={text} onChangeText={setText} placeholder="2026-12-31" placeholderTextColor={Palette.textMuted} autoFocus />
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
            <Pressable style={[styles.miniBtn, { backgroundColor: Palette.primarySoft }]} onPress={onCancel}>
              <Text weight="semiBold" size={15} color={Palette.primary}>Cancel</Text>
            </Pressable>
            <Pressable
              style={[styles.miniBtn, { backgroundColor: Palette.primary, flex: 1 }]}
              onPress={() => {
                const d = new Date(text);
                onSubmit(isNaN(d.getTime()) ? null : d);
              }}
            >
              <Text weight="semiBold" size={15} color={Palette.white}>OK</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    paddingHorizontal: 22,
    paddingTop: 24,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    minHeight: 63,
    borderRadius: 15,
    backgroundColor: Palette.white,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
    justifyContent: 'center',
  },
  cardAccent: {
    backgroundColor: Palette.primary,
  },
  cardText: {},
  iconChip: {
    position: 'absolute',
    left: 16,
    top: 19,
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  leftIcon: {
    position: 'absolute',
    left: 16,
    top: 19,
  },
  chevron: {
    position: 'absolute',
    right: 16,
    top: 19,
  },
  nameInput: {
    fontFamily: 'LexendDeca_400Regular',
    fontSize: 14,
    color: Palette.textPrimary,
    padding: 0,
    marginTop: 5,
  },
  descInput: {
    fontFamily: 'LexendDeca_400Regular',
    fontSize: 11,
    color: Palette.textPrimary,
    padding: 0,
    marginTop: 8,
    minHeight: 80,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  priorityChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: Palette.white,
    borderWidth: 1,
    borderColor: Palette.primarySoft,
  },
  errorText: {
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    paddingTop: 16,
    paddingBottom: 24,
  },
  actionButton: {
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
  },
  saveButton: {
    backgroundColor: Palette.primary,
  },
  deleteButton: {
    backgroundColor: Palette.danger,
    flex: 0.6,
  },
  modalRoot: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  sheet: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 15,
    backgroundColor: Palette.white,
    padding: 16,
    ...CardShadow,
  },
  sheetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Palette.primarySoft,
  },
  sheetInput: {
    fontFamily: 'LexendDeca_400Regular',
    fontSize: 15,
    color: Palette.textPrimary,
    borderWidth: 1,
    borderColor: Palette.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  miniBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
});
