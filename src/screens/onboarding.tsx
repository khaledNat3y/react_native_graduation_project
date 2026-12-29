import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/backdrop';
import { PrimaryButton } from '@/components/buttons';
import { Text } from '@/components/text';
import { DesignWidth, Palette } from '@/constants/design';
import { useAuth } from '@/services/auth';

const FLOATERS = [
  { src: require('../../assets/figma/female_sitting_on_the_floor_with_cup_in_hand_and_laptop_on_leg_159x184.png'), x: 131, y: 147, w: 159, h: 184 },
  { src: require('../../assets/figma/vase_with_tulips_glasses_and_pencil_36x52.png'), x: 79, y: 279, w: 36, h: 52 },
  { src: require('../../assets/figma/Blue_stopwatch_with_pink_arrow_40x50.png'), x: 104, y: 69, w: 40, h: 50 },
  { src: require('../../assets/figma/multicolored_smartphone_notifications_62x42.png'), x: 245, y: 225, w: 62, h: 42 },
  { src: require('../../assets/figma/pie_chart_26x26.png'), x: 84, y: 180, w: 26, h: 26 },
  { src: require('../../assets/figma/close_up_of_pink_coffee_cup_18x22.png'), x: 67, y: 310, w: 18, h: 22 },
  { src: require('../../assets/figma/Blue_desk_calendar_36x33.png'), x: 276, y: 136, w: 36, h: 33 },
];

export default function OnboardingScreen() {
  const { width, height } = useWindowDimensions();
  const sx = width / DesignWidth;
  const sy = height / 812;
  const { token, loading } = useAuth();

  useEffect(() => {
    if (!loading && token) {
      router.replace('/home');
    }
  }, [loading, token]);

  return (
    <View style={styles.container}>
      <Backdrop variant="onboarding" />
      <SafeAreaView style={StyleSheet.absoluteFill} edges={['top', 'bottom']}>
        {FLOATERS.map((f, i) => (
          <Image
            key={i}
            source={f.src}
            style={{
              position: 'absolute',
              left: f.x * sx,
              top: f.y * sy,
              width: f.w * sx,
              height: f.h * sx,
            }}
            contentFit="contain"
          />
        ))}

        <View style={[styles.titleWrap, { top: 513 * sy }]}>
          <Text weight="semiBold" size={24 * sx} color={Palette.textPrimary} lineHeight={30 * sx} style={styles.center}>
            {'Task Management &\nTo-Do List'}
          </Text>
        </View>

        <View style={[styles.subtitleWrap, { top: 593 * sy }]}>
          <Text size={14 * sx} color={Palette.textSecondary} lineHeight={17.5 * sx} style={styles.center}>
            {'This productive tool is designed to help\nyou better manage your task \nproject-wise conveniently!'}
          </Text>
        </View>

        <PrimaryButton
          title="Let’s Start"
          onPress={() => router.push('/login')}
          style={[styles.button, { top: 687 * sy, left: 22 * sx, right: 22 * sx, height: 52 * sy }]}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Palette.white,
  },
  center: {
    textAlign: 'center',
  },
  titleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  subtitleWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  button: {
    position: 'absolute',
  },
});
