import { useTranslation } from 'react-i18next';
import { Redirect, Stack, type Href } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AppAlertProvider } from '~/components/AppAlert';

import { SplashHero } from './IntroScreen';
import { OnboardingProvider, useOnboarding } from './Onboarding';
import { Action, palette } from './UI';

const destinations = {
  intro: '/(onboarding)/intro',
  welcome: '/(onboarding)/welcome',
  nickname: '/(onboarding)/nickname',
  location: '/(onboarding)/location',
  ready: '/(drawer)/(tabs)',
} satisfies Record<string, Href>;

function RootStack() {
  const { t } = useTranslation();
  const { stage } = useOnboarding();
  const onboarding = stage !== 'ready' && stage !== 'loading' && stage !== 'error';
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
      <Stack.Screen name="index" />
      <Stack.Protected guard={onboarding}>
        <Stack.Screen name="(onboarding)" />
      </Stack.Protected>
      <Stack.Protected guard={stage === 'ready'}>
        <Stack.Screen name="(drawer)" />
        <Stack.Screen name="hunt" />
        <Stack.Screen
          name="premium"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
        <Stack.Screen
          name="modal"
          options={{ title: t('nav.modal'), headerShown: true, presentation: 'modal' }}
        />
      </Stack.Protected>
    </Stack>
  );
}

export function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <AppAlertProvider>
          <OnboardingProvider>
            <RootStack />
          </OnboardingProvider>
        </AppAlertProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export function StartupScreen() {
  const { t } = useTranslation();
  const { stage, retry } = useOnboarding();
  if (stage !== 'loading' && stage !== 'error') return <Redirect href={destinations[stage]} />;

  return (
    <SplashHero
      subtitle={stage === 'error' ? t('intro.startupError') : t('intro.tagline')}
      footer={
        stage === 'error' ? (
          <View style={styles.retry}>
            <Action title={t('common.retry')} onPress={retry} />
          </View>
        ) : undefined
      }
    />
  );
}

export function OnboardingLayout() {
  const { stage } = useOnboarding();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: palette.bg } }}>
      <Stack.Protected guard={stage === 'intro'}>
        <Stack.Screen name="intro" />
      </Stack.Protected>
      <Stack.Protected guard={stage === 'welcome'}>
        <Stack.Screen name="welcome" />
        <Stack.Screen name="phone" />
        <Stack.Screen name="email" />
      </Stack.Protected>
      <Stack.Protected guard={stage === 'nickname'}>
        <Stack.Screen name="nickname" />
      </Stack.Protected>
      <Stack.Protected guard={stage === 'location'}>
        <Stack.Screen name="location" />
      </Stack.Protected>
    </Stack>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  retry: { marginTop: 20, width: '100%' },
});
