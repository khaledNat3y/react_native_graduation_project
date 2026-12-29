import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, IconName } from '@/components/icon';
import { Palette, PrimaryButtonShadow } from '@/constants/design';

export type NavTab = 'home' | 'calendar' | 'add' | 'document' | 'profile';

type Props = {
  active?: Exclude<NavTab, 'add'>;
  onNavigate?: (tab: NavTab) => void;
};

function NavItem({
  tab,
  active,
  onPress,
}: {
  tab: Exclude<NavTab, 'add'>;
  active?: boolean;
  onPress?: () => void;
}) {
  const iconName: IconName =
    tab === 'home'
      ? active
        ? 'home'
        : 'homeOutline'
      : tab === 'calendar'
        ? active
          ? 'calendar'
          : 'calendarOutline'
        : tab === 'document'
          ? 'document'
          : 'profile';
  return (
    <Pressable onPress={onPress} style={styles.item} hitSlop={8}>
      <Icon name={iconName} size={24} style={active ? styles.activeIcon : undefined} />
    </Pressable>
  );
}

export function BottomNav({ active, onNavigate }: Props) {
  const insets = useSafeAreaInsets();
  const go = (tab: NavTab) => () => onNavigate?.(tab);
  return (
    <View style={[styles.container, { paddingBottom: insets.bottom }]} pointerEvents="box-none">
      <View style={styles.bar}>
        <View style={styles.row}>
          <NavItem tab="home" active={active === 'home'} onPress={go('home')} />
          <NavItem tab="calendar" active={active === 'calendar'} onPress={go('calendar')} />
          <View style={styles.fabSpacer} />
          <NavItem tab="document" onPress={go('document')} />
          <NavItem tab="profile" onPress={go('profile')} />
        </View>
      </View>
      <Pressable
        onPress={go('add')}
        style={({ pressed }) => [styles.fab, PrimaryButtonShadow, pressed && { opacity: 0.85 }]}
      >
        <Icon name="add" size={28} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 78,
  },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 56,
    backgroundColor: Palette.primarySoftAlt,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    overflow: 'visible',
  },
  row: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
  },
  item: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeIcon: {
    shadowColor: Palette.primary,
    shadowOpacity: 0.35,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  fabSpacer: {
    width: 44,
  },
  fab: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
