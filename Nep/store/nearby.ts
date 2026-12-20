import * as Location from 'expo-location';
import * as Network from 'expo-network';
import { AppState } from 'react-native';
import { clearNearby, readNearby } from '../services/gemCache';
import { readOwnedGems } from '../components/hunt/vaultStorage';
import { Operation, RequestStatus } from '../types/requests';
import { loadNearby } from './gems';
import { actions, refresh } from './nep';
import type { AppDispatch, RootState, store } from './store';

export function prefetchNearby() {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const start = getState().nep;
    if (
      !start.nearbyAccount ||
      !start.nearbyOnline ||
      AppState.currentState !== 'active' ||
      start.requests[Operation.Nearby]?.status === RequestStatus.Loading
    )
      return;
    if (!(await Location.getForegroundPermissionsAsync()).granted) return;

    const location = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    const current = getState().nep;
    // A manual map request or a session change takes precedence over a slow location lookup.
    if (
      current.nearbyAccount !== start.nearbyAccount ||
      !current.nearbyOnline ||
      current.requests[Operation.Nearby] !== start.requests[Operation.Nearby] ||
      AppState.currentState !== 'active'
    )
      return;
    await dispatch(loadNearby(location.coords));
  };
}

export function monitorNearby(account: string, app: typeof store) {
  const { dispatch, getState } = app;
  dispatch(actions.nearbyStarted(account));
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let previousPins = getState().nep.pins;
  const unsubscribe = app.subscribe(() => {
    const { pins } = getState().nep;
    if (pins === previousPins) return;
    previousPins = pins;
    clearTimeout(timer);
    if (!pins.length) return;
    const expiry = Math.min(...pins.map((pin) => Date.parse(pin.expires_at)));
    // A Gem may outlive the maximum native timeout. Recheck at least once a day.
    timer = setTimeout(
      () => dispatch(actions.expirePins(Date.now())),
      Math.min(expiry - Date.now(), 86_400_000)
    );
  });

  const restored = Promise.all([
    readNearby(account).then((snapshot) => {
      const state = getState().nep;
      if (
        !stopped &&
        snapshot &&
        state.pinsSavedAt === null &&
        state.requests[Operation.Nearby]?.status !== RequestStatus.Failed
      ) {
        dispatch(actions.pinsLoaded({ ...snapshot, fromCache: true }));
      }
    }),
    readOwnedGems(account).then((owned) => {
      if (stopped) return;
      for (const gem of owned) {
        dispatch(actions.unlocked(gem));
      }
    }),
  ]);

  function connectivity(network: Network.NetworkState) {
    if (stopped) return;
    const online =
      network.isConnected !== false &&
      network.isInternetReachable !== false &&
      network.type !== Network.NetworkStateType.NONE;
    if (online === getState().nep.nearbyOnline) return;
    dispatch(actions.connectivityChanged(online));
    if (online)
      refresh(
        restored.then(() => {
          if (!stopped) return dispatch(prefetchNearby());
        })
      );
  }

  const network = Network.addNetworkStateListener(connectivity);
  refresh(
    Network.getNetworkStateAsync().then((initial) => {
      if (getState().nep.nearbyOnline === null) connectivity(initial);
    })
  );
  const foreground = AppState.addEventListener('change', (state) => {
    if (state !== 'active') return;
    dispatch(actions.expirePins(Date.now()));
    refresh(dispatch(prefetchNearby()));
  });

  return () => {
    stopped = true;
    network.remove();
    foreground.remove();
    unsubscribe();
    clearTimeout(timer);
    refresh(clearNearby(account));
  };
}
