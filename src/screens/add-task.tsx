import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/backdrop';
import { TaskForm } from '@/components/task-form';
import { ScreenHeader } from '@/components/screen-header';
import { Palette } from '@/constants/design';
import { useRequireAuth } from '@/services/auth';

export default function AddTaskScreen() {
  const { ready } = useRequireAuth();

  if (!ready) {
    return <View style={styles.container} />;
  }

  return (
    <View style={styles.container}>
      <Backdrop variant="app" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader title="Add Task" onBack={() => router.back()} />
        <TaskForm mode="add" onSaved={() => router.back()} />
      </SafeAreaView>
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
});
