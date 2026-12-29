import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { Icon, IconName } from '@/components/icon';
import { Text } from '@/components/text';
import { Palette } from '@/constants/design';

type Props = {
  label: string;
  icon: IconName;
  placeholder?: string;
  secureTextEntry?: boolean;
  /** design-space (375pt) position of the label */
  left: number;
  top: number;
  width?: number;
  sx: number;
  sy: number;
  value?: string;
  onChangeText?: (t: string) => void;
  keyboardType?: 'default' | 'email-address' | 'numeric';
};

export function AuthField({ label, icon, placeholder, secureTextEntry, left, top, width = 263, sx, sy, value, onChangeText, keyboardType }: Props) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ position: 'absolute', left: left * sx, top: top * sy }}>
      <Text weight="semiBold" size={16 * sx} color={Palette.black} style={{ marginBottom: 12 * sy }}>
        {label}
      </Text>
      <View
        style={[
          styles.input,
          {
            width: width * sx,
            height: 40 * sy,
            borderRadius: 10 * sx,
            borderColor: focused ? Palette.primary : Palette.primaryLight,
          },
        ]}
      >
        <Icon name={icon} size={20 * sx} style={styles.icon} />
        <TextInput
          style={[styles.inputText, { fontSize: 16 * sx, height: 40 * sy }]}
          placeholder={placeholder}
          placeholderTextColor={Palette.textMuted}
          secureTextEntry={secureTextEntry}
          autoCapitalize="none"
          keyboardType={secureTextEntry ? 'default' : (keyboardType ?? 'default')}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  input: {
    backgroundColor: Palette.primaryLight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 10,
  },
  icon: {
    opacity: 0.9,
  },
  inputText: {
    flex: 1,
    fontFamily: 'LexendDeca_600SemiBold',
    color: Palette.black,
    padding: 0,
  },
});
