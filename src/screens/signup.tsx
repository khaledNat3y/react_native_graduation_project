import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthField } from '@/components/auth-field';
import { Backdrop } from '@/components/backdrop';
import { PrimaryButton } from '@/components/buttons';
import { Icon } from '@/components/icon';
import { Text } from '@/components/text';
import { DesignWidth, Palette } from '@/constants/design';
import { useAuth } from '@/services/auth';

export default function SignupScreen() {
  const { width, height } = useWindowDimensions();
  const sx = width / DesignWidth;
  const sy = height / 812;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();

  const submit = async () => {
    if (!email.trim() || !password) {
      setError('Please fill in all fields');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await register(email.trim(), password);
      router.replace('/home');
    } catch (e: any) {
      setError(e?.message ?? 'Sign up failed — please try again');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Backdrop variant="auth" />
      <SafeAreaView style={StyleSheet.absoluteFill} edges={['top', 'bottom']}>
        <View style={[styles.header, { top: 60 * sy }]}>
          <Text weight="semiBold" size={32 * sx} color={Palette.textDark} lineHeight={40 * sx} style={styles.center}>
            Welcome
          </Text>
          <Text weight="semiBold" size={16 * sx} color={Palette.textDark} lineHeight={20 * sx} style={[styles.center, { marginTop: 7 * sy }]}>
            It’s time to be productive
          </Text>
        </View>

        {/* badge + heading row */}
        <View style={[styles.badge, { left: 35 * sx, top: 209 * sy, width: 41 * sx, height: 40 * sy, borderRadius: 20 * sx }]}>
          <Icon name="signin" size={24 * sx} tintColor={Palette.white} />
        </View>
        <View style={[styles.formHeader, { left: 88 * sx, top: 208 * sy }]}>
          <Text weight="semiBold" size={24 * sx} color={Palette.textDark} lineHeight={30 * sx}>
            Sign Up
          </Text>
          <Text weight="semiBold" size={13 * sx} color={Palette.textDark} lineHeight={16.3 * sx} style={{ marginTop: 6 * sy }}>
            Enter Your Credentials to continue
          </Text>
        </View>

        <View style={[styles.divider, { top: 286 * sy, left: 35 * sx, width: 303 * sx }]} />

        <AuthField label="Email" icon="person" placeholder="Email Address" left={54} top={307} sx={sx} sy={sy} keyboardType="email-address" value={email} onChangeText={setEmail} />
        <AuthField label="Password" icon="password" placeholder="Password" secureTextEntry left={51} top={392} sx={sx} sy={sy} value={password} onChangeText={setPassword} />
        <AuthField label="Confirm Password" icon="password" placeholder="Confirm Password" secureTextEntry left={54} top={485} sx={sx} sy={sy} value={confirm} onChangeText={setConfirm} />

        {error && (
          <Text size={13 * sx} color={Palette.danger} style={[styles.error, { top: 588 * sy, left: 40 * sx, right: 40 * sx }]}>
            {error}
          </Text>
        )}

        <PrimaryButton
          title={submitting ? 'Creating account…' : 'Let’s Start'}
          onPress={submit}
          style={[styles.button, { top: 626 * sy, left: 35 * sx, right: 35 * sx, height: 52 * sy }, submitting && { opacity: 0.7 }]}
        />

        <Pressable onPress={() => router.push('/login')} style={[styles.switchLink, { top: 690 * sy }]}>
          <Text size={13 * sx} color={Palette.primary} weight="semiBold">
            Already have an account? Log In
          </Text>
        </Pressable>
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
  header: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  badge: {
    position: 'absolute',
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formHeader: {
    position: 'absolute',
  },
  divider: {
    position: 'absolute',
    height: 1,
    backgroundColor: 'rgba(19,15,38,0.12)',
  },
  error: {
    position: 'absolute',
    textAlign: 'center',
  },
  button: {
    position: 'absolute',
  },
  switchLink: {
    position: 'absolute',
    alignSelf: 'center',
  },
});
