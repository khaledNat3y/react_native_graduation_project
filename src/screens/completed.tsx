import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/backdrop';
import { BottomNav, NavTab } from '@/components/bottom-nav';
import { Icon, IconName } from '@/components/icon';
import { ScreenHeader } from '@/components/screen-header';
import { Text } from '@/components/text';
import { CardShadow, Palette } from '@/constants/design';
import { useRemoteData } from '@/hooks/use-remote-data';
import { categoryApi, taskApi } from '@/services/api';
import { useAuth, useRequireAuth } from '@/services/auth';
import { Category, extractCategories, extractTasks, parseApiDate, Task } from '@/types';

const CATEGORY_COLORS = [Palette.chipPink, Palette.chipLavender, Palette.chipPeach, Palette.chipYellow];
const CATEGORY_ICONS: IconName[] = ['briefcase', 'userOctagon', 'bookOrange', 'bookYellow'];

function formatDoneDate(task: Task) {
  const raw = task.completed_at ?? task.due_date;
  const d = parseApiDate(raw);
  if (!d) return '';
  return d.toLocaleDateString([], { day: 'numeric', month: 'short', year: 'numeric' });
}

export default function CompletedScreen() {
  const { logout } = useAuth();
  const { ready } = useRequireAuth();
  const [actionError, setActionError] = useState<string | null>(null);

  const completed = useRemoteData(async () => extractTasks(await taskApi.completed()));
  const categories = useRemoteData(async () => extractCategories(await categoryApi.list()));

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    (categories.data ?? []).forEach(c => map.set(String(c.id), c));
    return map;
  }, [categories.data]);

  const navigate = (tab: NavTab) => {
    if (tab === 'home') router.push('/home');
    else if (tab === 'calendar') router.push('/tasks');
    else if (tab === 'add') router.push('/add-project');
    else if (tab === 'document') return;
    else if (tab === 'profile') logout();
  };

  const undo = useCallback(
    async (task: Task) => {
      setActionError(null);
      try {
        await taskApi.undo(task.id);
        await completed.refresh();
      } catch (e: any) {
        setActionError(e?.message ?? 'Could not restore task');
      }
    },
    [completed]
  );

  const tasks = completed.data ?? [];

  if (!ready) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <Backdrop variant="app" />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title="Completed Tasks" onBack={() => router.back()} />
        {completed.loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={Palette.primary} />
          </View>
        ) : (
          <ScrollView contentContainerStyle={styles.list} showsVerticalScrollIndicator={false}>
            {actionError && (
              <Text size={13} color={Palette.danger} style={{ marginBottom: 8 }}>
                {actionError}
              </Text>
            )}
            {tasks.map(task => {
              const cat = task.category_id ? categoryMap.get(String(task.category_id)) : undefined;
              const catName = cat?.name ?? task.category_name ?? 'General';
              const idx = [...catName].reduce((acc, ch) => acc + ch.charCodeAt(0), 0) % CATEGORY_COLORS.length;
              return (
                <View key={String(task.id)} style={[styles.card, CardShadow]}>
                  <View style={styles.cardTop}>
                    <View style={[styles.doneBadge, { backgroundColor: Palette.statusDoneBg }]}>
                      <Text size={9} color={Palette.statusDoneText} weight="semiBold">DONE</Text>
                    </View>
                    <View style={[styles.iconChip, { backgroundColor: CATEGORY_COLORS[idx] }]}>
                      <Icon name={CATEGORY_ICONS[idx]} size={14} />
                    </View>
                  </View>
                  <Text size={14} color={Palette.textPrimary} lineHeight={18} style={{ marginTop: 10 }}>
                    {task.title}
                  </Text>
                  <Text size={11} color={Palette.textSecondary} lineHeight={14} style={{ marginTop: 6 }}>
                    {catName}
                    {formatDoneDate(task) ? `  •  Done ${formatDoneDate(task)}` : ''}
                  </Text>
                  <Pressable style={({ pressed }) => [styles.undoBtn, pressed && { opacity: 0.85 }]} onPress={() => undo(task)}>
                    <Text size={13} color={Palette.primary} weight="semiBold">Undo</Text>
                  </Pressable>
                </View>
              );
            })}
            {tasks.length === 0 && (
              <View style={styles.centerState}>
                <Text size={14} color={Palette.textSecondary}>
                  No completed tasks yet — check things off in Today’s Tasks.
                </Text>
              </View>
            )}
          </ScrollView>
        )}
      </SafeAreaView>
      <BottomNav active="document" onNavigate={navigate} />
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
  list: {
    paddingHorizontal: 22,
    paddingTop: 24,
    gap: 16,
    paddingBottom: 120,
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  card: {
    borderRadius: 15,
    backgroundColor: Palette.white,
    padding: 16,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  doneBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  iconChip: {
    width: 28,
    height: 28,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  undoBtn: {
    alignSelf: 'flex-start',
    marginTop: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 9,
    backgroundColor: Palette.primarySoft,
  },
});
