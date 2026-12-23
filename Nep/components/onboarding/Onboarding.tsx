// Contribution record: ../../../AI_ASSISTANCE.md.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Linking from 'expo-linking';
import * as Location from 'expo-location';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { useAppAlert } from '~/components/AppAlert';
import { useAppDispatch } from '~/store/store';
import { prefetchNearby } from '~/store/nearby';
import { refresh } from '~/store/nep';
import { loadProfile } from '~/store/users';
import { supabase } from '~/utils/supabase';

import { exchangeOAuthCallback } from './oauth';
import { errorMessage } from './UI';

const introKey = 'onboarding.introSeen';
type Stage = 'loading' | 'error' | 'intro' | 'welcome' | 'nickname' | 'location' | 'ready';

type OnboardingState = {
  stage: Stage;
  finishIntro: () => Promise<void>;
  finishNickname: () => void;
  requestLocation: () => Promise<void>;
  canAskLocation: boolean;
  resetOnboarding: () => Promise<void>;
  retry: () => void;
};

const OnboardingContext = createContext<OnboardingState | null>(null);

export function useOnboarding() {
  const state = useContext(OnboardingContext);
  if (!state) throw new Error('OnboardingProvider is required.');
  return state;
}

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const showAlert = useAppAlert();
  const dispatch = useAppDispatch();
  const [seenIntro, setSeenIntro] = useState<boolean | null>(null);
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  const [profile, setProfile] = useState<{ userId: string; hasNickname: boolean }>();
  const [permission, setPermission] = useState<Location.LocationPermissionResponse>();
  const [failed, setFailed] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const onFailure = () => {
      if (active) setFailed(true);
    };
    const checkLocation = () => {
      void Location.getForegroundPermissionsAsync()
        .then((result) => {
          if (active) setPermission(result);
        })
        .catch(onFailure);
    };
    void AsyncStorage.getItem(introKey)
      .then((value) => {
        if (active) setSeenIntro(value === 'true');
      })
      .catch(onFailure);
    const { data } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const id = session?.user.id ?? null;
      setUserId(id);
      setProfile((current) => (current?.userId === id ? current : undefined));
    });
    const updateAppState = (state: string) => {
      if (state === 'active') {
        checkLocation();
        void supabase.auth.startAutoRefresh();
      } else {
        void supabase.auth.stopAutoRefresh();
      }
    };
    checkLocation();
    const subscription = AppState.addEventListener('change', updateAppState);
    if (AppState.currentState === 'active') {
      void supabase.auth.startAutoRefresh();
    }
    return () => {
      active = false;
      data.subscription.unsubscribe();
      subscription.remove();
      void supabase.auth.stopAutoRefresh();
    };
  }, [attempt]);

  useEffect(() => {
    // When the OS relaunches the app for an OAuth redirect, there is no browser promise to resolve.
    void Linking.getInitialURL()
      .then(exchangeOAuthCallback)
      .catch((error: unknown) => {
        showAlert('googleFailed', errorMessage(error));
      });
  }, [showAlert]);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    void dispatch(loadProfile())
      .then((result) => {
        if (active) setProfile({ userId, hasNickname: Boolean(result?.username) });
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [dispatch, userId, attempt]);

  let stage: Stage = 'loading';
  if (resetting) stage = 'loading';
  else if (failed) stage = 'error';
  else if (seenIntro === false) stage = 'intro';
  else if (seenIntro && userId === null) stage = 'welcome';
  else if (seenIntro && userId && profile?.userId === userId) {
    if (!profile.hasNickname) stage = 'nickname';
    else if (permission) stage = permission.granted ? 'ready' : 'location';
  }

  return (
    <OnboardingContext.Provider
      value={{
        stage,
        canAskLocation: permission?.canAskAgain ?? true,
        finishIntro: async () => {
          await AsyncStorage.setItem(introKey, 'true');
          setSeenIntro(true);
        },
        finishNickname: () => {
          if (userId) setProfile({ userId, hasNickname: true });
        },
        requestLocation: async () => {
          const result = await Location.requestForegroundPermissionsAsync();
          setPermission(result);
          if (result.granted) refresh(dispatch(prefetchNearby()));
        },
        resetOnboarding: async () => {
          setResetting(true);
          try {
            const { error } = await supabase.auth.signOut({ scope: 'local' });
            if (error) throw error;
            await AsyncStorage.removeItem(introKey);
            setUserId(null);
            setProfile(undefined);
            setSeenIntro(false);
          } finally {
            setResetting(false);
          }
        },
        retry: () => {
          setFailed(false);
          setAttempt((value) => value + 1);
        },
      }}>
      {children}
    </OnboardingContext.Provider>
  );
}
