import { ApiCode, type ApiFailure } from '../types/api';
import { ApiError, apiFailure } from '../utils/api';
import { type UUID } from '../types/shared';
import {
  type Coordinates,
  type Pin,
  type NearbySnapshot,
  type Rating,
  type RatingInput,
  type Unlocked,
} from '../types/gems';
import { type PassStatus } from '../types/passes';
import { type Profile } from '../types/users';
import { type Policy } from '../types/policy';
import { Operation, RequestStatus, type RequestKey, type RequestState } from '../types/requests';
import { type AppDispatch, type RootState } from './store';
import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { uuidv7 } from 'uuidv7';

export interface NepState {
  policy: Policy | null;
  profile: Omit<Profile, Operation.Pass> | null;
  pass: PassStatus | null;
  center: Coordinates | null;
  nearbyAccount: string | null;
  nearbyOnline: boolean | null;
  pinsSavedAt: number | null;
  pinsFromCache: boolean;
  pins: Pin[];
  unlockedById: Record<UUID, Unlocked>;
  requests: Partial<Record<RequestKey, RequestState>>;
}

const initialState: NepState = {
  policy: null,
  profile: null,
  pass: null,
  center: null,
  nearbyAccount: null,
  nearbyOnline: null,
  pinsSavedAt: null,
  pinsFromCache: false,
  pins: [],
  unlockedById: {},
  requests: {},
};

const slice = createSlice({
  name: 'nep',
  initialState,
  reducers: {
    resetSession: (state) => ({ ...initialState, policy: state.policy }),

    request(state, { payload }: PayloadAction<{ key: RequestKey; request: RequestState }>) {
      state.requests[payload.key] = payload.request;
    },

    policyLoaded(state, action: PayloadAction<Policy>) {
      state.policy = action.payload;
    },

    profileLoaded(state, { payload }: PayloadAction<Profile>) {
      const { pass, ...profile } = payload;
      state.profile = profile;
      state.pass = pass ?? null;
    },

    passLoaded(state, action: PayloadAction<PassStatus>) {
      state.pass = action.payload;
    },

    nearbyStarted(state, action: PayloadAction<string>) {
      state.nearbyAccount = action.payload;
    },

    connectivityChanged(state, action: PayloadAction<boolean>) {
      state.nearbyOnline = action.payload;
      if (!action.payload && state.pinsSavedAt !== null) state.pinsFromCache = true;
    },

    clearPins(state) {
      state.center = null;
      state.pins = [];
      state.pinsSavedAt = null;
      state.pinsFromCache = false;
      state.unlockedById = {};
    },

    expirePins(state, { payload: now }: PayloadAction<number>) {
      state.pins = state.pins.filter((pin) => Date.parse(pin.expires_at) > now);
      for (const detail of Object.values(state.unlockedById)) {
        if (Date.parse(detail.expires_at) <= now) delete state.unlockedById[detail.id];
      }
    },

    pinsLoaded(state, { payload }: PayloadAction<NearbySnapshot & { fromCache: boolean }>) {
      state.center = payload.center;
      state.pins = payload.pins;
      state.pinsSavedAt = payload.savedAt;
      state.pinsFromCache = payload.fromCache || state.nearbyOnline === false;
      if (payload.fromCache) return;

      for (const pin of state.pins) {
        const detail = state.unlockedById[pin.id];
        if (detail) detail.expires_at = pin.expires_at;
      }
    },

    unlocked(state, { payload }: PayloadAction<Unlocked>) {
      state.unlockedById[payload.id] = payload;
    },

    removeDetail(state, action: PayloadAction<UUID>) {
      delete state.unlockedById[action.payload];
    },

    uploaded(state, action: PayloadAction<UUID>) {
      const detail = state.unlockedById[action.payload];
      if (detail) detail.has_image = true;
    },

    rated(state, { payload }: PayloadAction<Rating & RatingInput & { id: UUID }>) {
      const detail = state.unlockedById[payload.id];
      if (!detail) return;

      detail.rating = payload.choice;
      if (payload.recorded) detail.expires_at = payload.expires_at;
    },
  },
});

export const nepReducer = slice.reducer;

export const { resetSession } = slice.actions;

export const actions = slice.actions;

// Keep fixes, pictures and submission bodies in the thunk closure, never in Redux actions.
export function run<T>(
  key: RequestKey,
  call: () => Promise<T>,
  commit?: (result: T, dispatch: AppDispatch, state: NepState) => void,
  onFailure?: (error: ApiFailure, dispatch: AppDispatch, state: NepState) => void
) {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const pending = getState().nep.requests[key];
    if (
      pending?.status === RequestStatus.Loading &&
      key !== Operation.Nearby &&
      key !== Operation.Pass &&
      key !== Operation.Profile
    ) {
      throw new ApiError(null, ApiCode.InProgress, 'Request already in progress.');
    }

    const id = uuidv7();
    dispatch(actions.request({ key, request: { id, status: RequestStatus.Loading } }));

    try {
      const result = await call();
      const state = getState().nep;
      if (state.requests[key]?.id !== id)
        throw new ApiError(null, ApiCode.Cancelled, 'Request superseded.');
      dispatch(
        actions.request({
          key,
          request: { id, status: RequestStatus.Succeeded },
        })
      );

      commit?.(result, dispatch, state);
      return result;
    } catch (cause) {
      if (getState().nep.requests[key]?.id === id) {
        const error = apiFailure(cause);
        dispatch(
          actions.request({
            key,
            request: { id, status: RequestStatus.Failed, error },
          })
        );
        onFailure?.(error, dispatch, getState().nep);
      }
      throw cause;
    }
  };
}

// Background reads report failures in requests; never turn a successful write into a failed one.
export function refresh(request: Promise<unknown>) {
  void request.catch(() => undefined);
}
