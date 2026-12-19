import { ApiCode, HttpStatus } from '../types/api';
import { ApiError } from '../utils/api';
import { type UUID } from '../types/shared';
import { Operation } from '../types/requests';
import { type AppDispatch, type RootState } from './store';
import { actions, run, refresh } from './nep';
import { passesApi } from '../services';

export function loadPass() {
  return run(
    Operation.Pass,
    () => passesApi.getPass(),
    (pass, dispatch) => dispatch(actions.passLoaded(pass))
  );
}

export function checkout(key: UUID) {
  return (dispatch: AppDispatch, getState: () => RootState) => {
    if (getState().nep.profile?.anonymous !== false)
      return Promise.reject(
        new ApiError(HttpStatus.Forbidden, ApiCode.Forbidden, 'Registered account required.')
      );

    return dispatch(
      run(
        Operation.Checkout,
        () => passesApi.checkout(key),
        (pass, send) => send(actions.passLoaded(pass)),
        (_, send) => refresh(send(loadPass()))
      )
    );
  };
}
