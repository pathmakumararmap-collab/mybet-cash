import { Redirect, Stack } from 'expo-router';
import { Platform } from 'react-native';

import { PushRouter } from '@/components/PushRouter';
import { useSession } from '@/store/session';
import { useColors } from '@/theme/colors';

/** Every screen in this group needs a logged-in agent. */
export default function AppLayout() {
  const signedIn = useSession((s) => s.signedIn);
  const c = useColors();
  if (!signedIn) return <Redirect href="/login" />;
  return (
    <>
      {Platform.OS !== 'web' ? <PushRouter /> : null}
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.bg } }}>
        <Stack.Screen name="pin" options={{ gestureEnabled: false }} />
        <Stack.Screen name="success" options={{ gestureEnabled: false }} />
        <Stack.Screen name="checking" options={{ gestureEnabled: false }} />
      </Stack>
    </>
  );
}
