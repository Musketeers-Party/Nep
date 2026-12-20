import * as Location from 'expo-location';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

import type { Fix } from '~/types/gems';
import type { Timestamp } from '~/types/shared';

export type LocationStatus = 'loading' | 'ready' | 'denied' | 'services_disabled' | 'error';

export function toFix(location: Location.LocationObject): Fix {
  return {
    latitude: location.coords.latitude,
    longitude: location.coords.longitude,
    accuracy_m: location.coords.accuracy ?? 999,
    captured_at: new Date(location.timestamp || Date.now()).toISOString() as Timestamp,
  };
}

export function useHuntLocation(active = true) {
  const [fix, setFix] = useState<Fix | null>(null);
  const [heading, setHeading] = useState<number | null>(null);
  const [status, setStatus] = useState<LocationStatus>('loading');
  const [canAskAgain, setCanAskAgain] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const watcherRef = useRef<Location.LocationSubscription | null>(null);
  const headingRef = useRef<Location.LocationSubscription | null>(null);

  const stopWatchers = useCallback(() => {
    watcherRef.current?.remove();
    watcherRef.current = null;
    headingRef.current?.remove();
    headingRef.current = null;
  }, []);

  const refresh = useCallback(() => {
    setStatus('loading');
    setErrorMessage(null);
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!active) {
      stopWatchers();
      return;
    }

    let cancelled = false;

    async function start() {
      try {
        const perm = await Location.getForegroundPermissionsAsync();
        if (cancelled) return;
        setCanAskAgain(perm.canAskAgain);

        if (!perm.granted) {
          setStatus('denied');
          setErrorMessage('Nép cần quyền truy cập vị trí để hiển thị bản đồ và mở khóa Gem.');
          return;
        }

        const servicesEnabled = await Location.hasServicesEnabledAsync();
        if (cancelled) return;
        if (!servicesEnabled) {
          setStatus('services_disabled');
          setErrorMessage('Dịch vụ vị trí (GPS) đang tắt trên thiết bị.');
          return;
        }

        const lastKnown = await Location.getLastKnownPositionAsync({ maxAge: 60_000 }).catch(
          () => null
        );
        if (!cancelled && lastKnown) {
          setFix(toFix(lastKnown));
          setStatus('ready');
        }

        const current = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        });
        if (cancelled) return;
        setFix(toFix(current));
        setStatus('ready');

        watcherRef.current = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 3_000,
            distanceInterval: 3,
          },
          (next) => {
            if (!cancelled) {
              setFix(toFix(next));
              setStatus('ready');
            }
          }
        );

        headingRef.current = await Location.watchHeadingAsync((h) => {
          if (!cancelled && Number.isFinite(h.trueHeading) && h.trueHeading >= 0) {
            setHeading(h.trueHeading);
          } else if (!cancelled && Number.isFinite(h.magHeading) && h.magHeading >= 0) {
            setHeading(h.magHeading);
          }
        }).catch(() => null);
      } catch (err) {
        if (cancelled) return;
        setStatus('error');
        setErrorMessage(
          err instanceof Error ? err.message : 'Không thể xác định được vị trí hiện tại.'
        );
      }
    }

    if (AppState.currentState === 'active') {
      void start();
    }

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && active) {
        stopWatchers();
        void start();
      } else {
        stopWatchers();
      }
    });

    return () => {
      cancelled = true;
      stopWatchers();
      appStateSub.remove();
    };
  }, [active, attempt, stopWatchers]);

  const getFreshFix = useCallback(async (): Promise<Fix> => {
    const perm = await Location.getForegroundPermissionsAsync();
    if (!perm.granted) {
      throw new Error('Chưa cấp quyền vị trí.');
    }
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      throw new Error('Dịch vụ vị trí (GPS) đang tắt.');
    }
    const fresh = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.BestForNavigation,
    });
    const nextFix = toFix(fresh);
    setFix(nextFix);
    setStatus('ready');
    return nextFix;
  }, []);

  return {
    fix,
    heading,
    status,
    canAskAgain,
    errorMessage,
    refresh,
    getFreshFix,
  };
}
