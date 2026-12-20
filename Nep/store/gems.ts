import { ApiCode, HttpStatus, type ApiFailure } from '../types/api';
import { ApiError } from '../utils/api';
import { clearNearby, mapPins, readNearby, sameArea, saveNearby } from '../services/gemCache';
import { saveOwnedGem } from '../components/hunt/vaultStorage';
import { type UUID, type Picture } from '../types/shared';
import {
  GemLimits,
  type Coordinates,
  type NearbySnapshot,
  type CreateGem,
  type Fix,
  type RatingInput,
  type ReportInput,
} from '../types/gems';
import { Operation, RequestStatus, type RequestState } from '../types/requests';
import { type AppDispatch, type RootState } from './store';
import { actions, run, refresh, type NepState } from './nep';
import { loadPass } from './passes';
import { gemsApi } from '../services';

function gemFailure(target?: UUID) {
  return (error: ApiFailure, dispatch: AppDispatch, state: NepState) => {
    if (error.code === ApiCode.DailyGemLimit || error.code === ApiCode.ProPassRequired)
      refresh(dispatch(loadPass()));
    if (target && (error.status === HttpStatus.NotFound || error.code === ApiCode.NotUnlocked)) {
      dispatch(actions.removeDetail(target));
      refreshMap(dispatch, state);
    }
  };
}

function refreshMap(dispatch: AppDispatch, state: NepState) {
  if (state.center) refresh(dispatch(loadNearby(state.center, { force: true })));
}

// A reset or a newer request replaces the Redux request object, isolating pending work.
const pendingNearby = new WeakMap<
  RequestState,
  { center: Coordinates; result: Promise<NearbySnapshot> }
>();

export function loadNearby({ latitude, longitude }: Coordinates, { force = false } = {}) {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const center = { latitude, longitude };
    const state = getState().nep;
    const { nearbyAccount, nearbyOnline, pinsSavedAt } = state;
    const request = state.requests[Operation.Nearby];
    const pending = request && pendingNearby.get(request);
    if (!force && nearbyOnline !== false && pending && sameArea(pending.center, center))
      return (await pending.result).pins;

    const age = pinsSavedAt === null ? Infinity : Date.now() - pinsSavedAt;
    let fromCache =
      nearbyOnline === false ||
      (!force &&
        age >= 0 &&
        age < GemLimits.nearbyFreshMs &&
        state.center !== null &&
        sameArea(state.center, center));
    if (fromCache && pinsSavedAt !== null && request?.status !== RequestStatus.Loading) {
      const now = Date.now();
      if (state.pins.some((pin) => Date.parse(pin.expires_at) <= now)) {
        dispatch(actions.expirePins(now));
      }
      return getState().nep.pins;
    }

    const result = dispatch(
      run(
        Operation.Nearby,
        async (): Promise<NearbySnapshot> => {
          if (!fromCache) {
            try {
              const pins = await gemsApi.nearby(center);
              const savedAt = Date.now();
              return { center, pins: mapPins(pins, savedAt), savedAt };
            } catch (error) {
              if (!(error instanceof ApiError && error.code === ApiCode.NetworkError)) throw error;
            }
          }

          // Distances belong to the last successful center, not the requested offline location.
          fromCache = true;
          const state = getState().nep;
          if (state.center && state.pinsSavedAt !== null) {
            const now = Date.now();
            return {
              center: state.center,
              savedAt: state.pinsSavedAt,
              pins: state.pins.filter((pin) => Date.parse(pin.expires_at) > now),
            };
          }
          const cached = nearbyAccount && (await readNearby(nearbyAccount));
          if (!cached)
            throw new ApiError(null, ApiCode.NetworkError, 'No nearby Gems saved offline.');
          return cached;
        },
        (result, send) => {
          if (!fromCache && nearbyAccount) refresh(saveNearby(nearbyAccount, result));
          send(actions.pinsLoaded({ ...result, fromCache }));
        },
        (error, send) => {
          if (error.status === HttpStatus.Unauthorized || error.status === HttpStatus.Forbidden) {
            send(actions.clearPins());
            if (nearbyAccount) refresh(clearNearby(nearbyAccount));
          }
        }
      )
    );
    const started = getState().nep.requests[Operation.Nearby];
    if (started && !fromCache) pendingNearby.set(started, { center, result });
    return (await result).pins;
  };
}

export function unlockGem(id: UUID, fix: Fix) {
  return run(
    `unlock:${id}`,
    () => gemsApi.unlock(id, fix),
    (detail, dispatch) => dispatch(actions.unlocked(detail)),
    gemFailure(id)
  );
}

export function createGem(input: CreateGem) {
  return run(
    Operation.Create,
    () => gemsApi.createGem(input),
    (created, dispatch, state) => {
      const unlocked = {
        ...created,
        message: input.message.trim(),
        has_image: false,
      };
      dispatch(actions.unlocked(unlocked));
      if (state.nearbyAccount) {
        refresh(saveOwnedGem(state.nearbyAccount, unlocked));
      }
      refresh(dispatch(loadPass()));
      refreshMap(dispatch, state);
    },
    gemFailure()
  );
}

export function uploadGemImage(id: UUID, file: Picture) {
  return run(
    `upload:${id}`,
    () => gemsApi.putGemImage(id, file),
    (_, dispatch) => dispatch(actions.uploaded(id)),
    gemFailure()
  );
}

export function rateGem(id: UUID, input: RatingInput) {
  return run(
    `rate:${id}`,
    () => gemsApi.rate(id, input),
    (result, dispatch, state) => {
      dispatch(actions.rated({ id, choice: input.choice, ...result }));
      refreshMap(dispatch, state);
    },
    gemFailure(id)
  );
}

export function reportGem(id: UUID, input: ReportInput) {
  return run(`report:${id}`, () => gemsApi.report(id, input), undefined, gemFailure(id));
}
