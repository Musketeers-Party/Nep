import { Stack } from 'expo-router';

import { palette } from '~/components/onboarding/UI';

export default function HuntLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: palette.bg },
      }}
    />
  );
}
