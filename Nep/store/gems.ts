import { ApiCode, HttpStatus, type ApiFailure } from '../types/api';
import { ApiError } from '../utils/api';
import { clearNearby, mapPins, readNearby, saveNearby } from '../services/gemCache';
import { type UUID, type Picture } from '../types/shared';
import {
  type Coordinates,
  type NearbySnapshot,
  type CreateGem,
  type Fix,
  type RatingInput,
  type ReportInput,
} from '../types/gems';
import { Operation } from '../types/requests';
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
  if (state.center) refresh(dispatch(loadNearby(state.center)));
}

export function loadNearby({ latitude, longitude }: Coordinates) {
  return async (dispatch: AppDispatch, getState: () => RootState) => {
    const center = { latitude, longitude };
    const { nearbyAccount, nearbyOnline } = getState().nep;
    let fromCache = false;

    const snapshot = await dispatch(
      run(
        Operation.Nearby,
        async (): Promise<NearbySnapshot> => {
          if (nearbyOnline !== false) {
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
    return snapshot.pins;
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
    (_, dispatch, state) => {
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
