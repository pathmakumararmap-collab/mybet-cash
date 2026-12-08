import { Redirect } from 'expo-router';

import { useSession } from '@/store/session';

export default function Index() {
  const signedIn = useSession((s) => s.signedIn);
  return <Redirect href={signedIn ? '/home' : '/login'} />;
}
