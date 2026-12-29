import { Redirect } from 'expo-router';

import { prefs } from '@/services/storage/prefs';

export default function Index() {
  return <Redirect href={prefs.isOnboardingDone() ? '/home' : '/onboarding'} />;
}
