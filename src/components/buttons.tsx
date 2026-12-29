import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { Palette, PrimaryButtonShadow } from '@/constants/design';

type Props = {
  title: string;
  onPress?: () => void;
  showArrow?: boolean;
  style?: object;
};

export function PrimaryButton({ title, onPress, showArrow = true, style }: Props) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.button, PrimaryButtonShadow, pressed && styles.pressed, style]}
    >
      <Text weight="semiBold" size={19} color={Palette.white} style={styles.label}>
        {title}
      </Text>
      {showArrow && (
        <View style={styles.arrow}>
          <Icon name="arrowLeft" size={24} tintColor={Palette.white} />
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 52,
    borderRadius: 14,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
  arrow: {
    position: 'absolute',
    right: 16,
    top: 14,
  },
  pressed: {
    opacity: 0.85,
  },
});
