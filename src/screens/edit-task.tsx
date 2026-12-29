import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Backdrop } from '@/components/backdrop';
import { TaskForm } from '@/components/task-form';
import { ScreenHeader } from '@/components/screen-header';
import { Palette } from '@/constants/design';

export default function EditTaskScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();

  useEffect(() => {
    if (!id) router.back();
  }, [id]);

  if (!id) return null;

  return (
    <View style={styles.container}>
      <Backdrop variant="app" />
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <ScreenHeader title="Edit Task" onBack={() => router.back()} />
        <TaskForm
          mode="edit"
          taskId={id}
          onSaved={() => router.back()}
          onDeleted={() => router.back()}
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
  safe: {
    flex: 1,
  },
});
