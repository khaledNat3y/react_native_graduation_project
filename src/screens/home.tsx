import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/backdrop';
import { BottomNav, NavTab } from '@/components/bottom-nav';
import { Icon, IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { CardShadow, Palette } from '@/constants/design';
import { useRemoteData } from '@/hooks/use-remote-data';
import { categoryApi, progressApi, taskApi } from '@/services/api';
import { useAuth, useRequireAuth } from '@/services/auth';
import { Category, extractCategories, extractProgress, extractTasks, Task } from '@/types';

const CATEGORY_COLORS = [Palette.chipPink, Palette.chipLavender, Palette.chipPeach, Palette.chipYellow];
const CATEGORY_ICONS: IconName[] = ['briefcase', 'userOctagon', 'bookOrange', 'bookYellow'];

function CountBadge({ count }: { count: number }) {
  return (
    <View style={styles.countBadge}>
      <Text size={11} color={Palette.primary} lineHeight={14}>
        {String(count)}
      </Text>
    </View>
  );
}

function taskCountForCategory(tasks: Task[], categoryId: string | number) {
  return tasks.filter(t => String(t.category_id) === String(categoryId)).length;
}

export default function HomeScreen() {
  const { user, logout } = useAuth();
  const { ready } = useRequireAuth();

  const progress = useRemoteData(async () => extractProgress(await progressApi.get()));
  const categories = useRemoteData(async () => extractCategories(await categoryApi.list()));
  const tasks = useRemoteData(async () => extractTasks(await taskApi.list()));

  const navigate = (tab: NavTab) => {
    if (tab === 'home') return;
    if (tab === 'calendar') router.push('/tasks');
    else if (tab === 'add') router.push('/add-project');
    else if (tab === 'document') router.push('/completed');
    else if (tab === 'profile') logout();
  };

  const allTasks = tasks.data ?? [];
  const activeCount = allTasks.filter(t => !t.is_completed).length;
  const cats: Category[] = categories.data ?? [];
  const percent = progress.data?.percent ?? 0;
  const displayName = user?.name && user.name !== 'USER' ? user.name : (user?.email ?? 'USER');

  if (!ready) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <Backdrop variant="app" />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          {/* header */}
          <View style={styles.header}>
            <Image
              source={require('../../assets/figma/Ellipse_15_d9d9d9_46x46.png')}
              style={styles.avatar}
              contentFit="cover"
            />
            <View style={styles.greeting}>
              <Text size={14} color={Palette.textPrimary} lineHeight={18}>
                Hello!
              </Text>
              <Text weight="semiBold" size={19} color={Palette.textPrimary} lineHeight={24} numberOfLines={1}>
                {displayName.toUpperCase()}
              </Text>
            </View>
            <Icon name="notification" size={24} />
          </View>

          {/* progress card */}
          <View style={[styles.progressCard, CardShadow]}>
            <View style={styles.progressLeft}>
              <Text size={14} color={Palette.white} lineHeight={18}>
                {percent >= 100 ? 'All Done!' : 'Your Today is\nAlmost Done!'}
              </Text>
              <Pressable style={styles.viewTasks} onPress={() => router.push('/tasks')}>
                <Text weight="semiBold" size={14} color={Palette.primary} lineHeight={18}>
                  View Tasks
                </Text>
              </Pressable>
            </View>
            <View style={styles.ringOuter}>
              <View style={styles.ringInner}>
                <Text weight="semiBold" size={14} color={Palette.primary}>
                  {progress.loading ? '…' : `${percent}%`}
                </Text>
              </View>
            </View>
            <Icon name="more" size={24} style={styles.moreIcon} />
          </View>

          {/* in progress */}
          <View style={styles.sectionRow}>
            <Text weight="semiBold" size={19} color={Palette.textPrimary} lineHeight={24}>
              In Progress
            </Text>
            <CountBadge count={activeCount} />
          </View>
          {cats.length === 0 ? (
            <Text size={13} color={Palette.textSecondary} style={{ marginTop: 12 }}>
              {categories.loading ? 'Loading categories…' : 'No categories yet — add a task to get started.'}
            </Text>
          ) : (
            <View style={styles.duoRow}>
              {cats.slice(0, 2).map((c, i) => (
                <Pressable
                  key={String(c.id)}
                  style={[styles.duoCard, { backgroundColor: i % 2 === 0 ? Palette.cardBlue : Palette.cardPeach }]}
                  onPress={() => router.push({ pathname: '/tasks', params: { category: String(c.id) } })}
                >
                  <View style={[styles.miniChip, { backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }]}>
                    <Icon name={CATEGORY_ICONS[i % CATEGORY_ICONS.length]} size={14} />
                  </View>
                  <Text size={11} color={Palette.textSecondary} lineHeight={14} style={{ marginTop: 8 }} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text size={14} color={Palette.black} lineHeight={18} style={{ marginTop: 4 }}>
                    {taskCountForCategory(allTasks, c.id)} tasks
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          {/* task groups */}
          <View style={[styles.sectionRow, { marginTop: 16 }]}>
            <Text weight="semiBold" size={19} color={Palette.textPrimary} lineHeight={24}>
              Task Groups
            </Text>
            <CountBadge count={cats.length} />
          </View>
          <View style={styles.groups}>
            {cats.map((c, i) => (
              <Pressable
                key={String(c.id)}
                style={[styles.groupCard, CardShadow]}
                onPress={() => router.push({ pathname: '/tasks', params: { category: String(c.id) } })}
              >
                <View style={[styles.groupIcon, { backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }]}>
                  <Icon name={CATEGORY_ICONS[i % CATEGORY_ICONS.length]} size={20} />
                </View>
                <View style={styles.groupText}>
                  <Text size={14} color={Palette.textPrimary} lineHeight={18} numberOfLines={1}>
                    {c.name}
                  </Text>
                  <Text size={11} color={Palette.textSecondary} lineHeight={14} style={{ marginTop: 4 }}>
                    {taskCountForCategory(allTasks, c.id)} Tasks
                  </Text>
                </View>
              </Pressable>
            ))}
            {!categories.loading && cats.length === 0 && (
              <Text size={13} color={Palette.textSecondary} style={{ paddingVertical: 12 }}>
                No task groups yet.
              </Text>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
      <BottomNav active="home" onNavigate={navigate} />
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
  scroll: {
    paddingHorizontal: 22,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 16,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  greeting: {
    flex: 1,
  },
  progressCard: {
    marginTop: 24,
    height: 146,
    borderRadius: 24,
    backgroundColor: Palette.primary,
    paddingHorizontal: 22,
    flexDirection: 'row',
    alignItems: 'center',
  },
  progressLeft: {
    flex: 1,
    gap: 18,
  },
  viewTasks: {
    alignSelf: 'flex-start',
    backgroundColor: '#EEE9FF',
    borderRadius: 9,
    paddingHorizontal: 18,
    paddingVertical: 9,
  },
  ringOuter: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#8764FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: Palette.primarySoftAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moreIcon: {
    position: 'absolute',
    top: 16,
    right: 16,
  },
  sectionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 24,
  },
  countBadge: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Palette.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  duoRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 16,
  },
  duoCard: {
    flex: 1,
    minHeight: 101,
    borderRadius: 19,
    padding: 16,
  },
  miniChip: {
    width: 24,
    height: 24,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groups: {
    marginTop: 16,
    gap: 16,
  },
  groupCard: {
    minHeight: 66,
    borderRadius: 15,
    backgroundColor: Palette.white,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 12,
  },
  groupIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupText: {
    flex: 1,
  },
});
