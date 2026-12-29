import { Text as RNText, TextProps, StyleSheet } from 'react-native';

import { FontFamily, Palette } from '@/constants/design';

type Props = TextProps & {
  weight?: 'regular' | 'semiBold';
  color?: string;
  size?: number;
  lineHeight?: number;
};

export function Text({ weight = 'regular', color = Palette.textPrimary, size = 14, lineHeight, style, ...rest }: Props) {
  return (
    <RNText
      style={[{ fontFamily: weight === 'semiBold' ? FontFamily.semiBold : FontFamily.regular, color, fontSize: size, lineHeight: lineHeight ?? Math.round(size * 1.25) }, style]}
      {...rest}
    />
  );
}

export const textStyles = StyleSheet.create({
  center: { textAlign: 'center' },
});
