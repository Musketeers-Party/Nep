import { ApiCode, HttpStatus, type ApiFailure } from '../types/api';
import { type UUID, type Picture } from '../types/shared';
import {
  type Coordinates,
  type CreateGem,
  type Fix,
  type RatingInput,
  type ReportInput,
} from '../types/gems';
import { Operation } from '../types/requests';
import { type AppDispatch } from './store';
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

export function loadNearby(center: Coordinates) {
  return (dispatch: AppDispatch) => {
    dispatch(actions.moved(center));

    return dispatch(
      run(
        Operation.Nearby,
        () => gemsApi.nearby(center),
        (pins, send) => send(actions.pinsLoaded({ pins, now: Date.now() }))
      )
    );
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
