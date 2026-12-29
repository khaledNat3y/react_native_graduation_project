import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Palette } from '@/constants/design';

type Props = {
  title: string;
  onBack?: () => void;
  onBell?: () => void;
};

export function ScreenHeader({ title, onBack, onBell }: Props) {
  return (
    <View style={styles.container}>
      <Pressable onPress={onBack} hitSlop={12} style={styles.side}>
        <Icon name="arrowLeft" size={24} />
      </Pressable>
      <Text weight="semiBold" size={19} color={Palette.textPrimary} style={styles.title} numberOfLines={1}>
        {title}
      </Text>
      <Pressable onPress={onBell} hitSlop={12} style={[styles.side, styles.bell]}>
        <Icon name="notification" size={24} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  side: {
    width: 24,
    alignItems: 'flex-start',
  },
  bell: {
    alignItems: 'flex-end',
  },
  title: {
    flex: 1,
    textAlign: 'center',
  },
});
