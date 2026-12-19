import { type Picture } from '../types/shared';
import { type Profile } from '../types/users';
import { Operation } from '../types/requests';
import { type AppDispatch } from './store';
import { actions, run, refresh } from './nep';
import { loadPass } from './passes';
import { usersApi } from '../services';

function saveProfile(profile: Profile, dispatch: AppDispatch) {
  dispatch(actions.profileLoaded(profile));
  if (!profile.pass) refresh(dispatch(loadPass()));
}

export function loadProfile() {
  return run(Operation.Profile, () => usersApi.getMe(), saveProfile);
}

export function changeUsername(username: string) {
  return run(Operation.Username, () => usersApi.updateUsername({ username }), saveProfile);
}

export function uploadAvatar(file: Picture) {
  return run(Operation.Avatar, () => usersApi.uploadAvatar(file), saveProfile);
}
