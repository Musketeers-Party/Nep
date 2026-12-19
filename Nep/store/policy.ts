import { Operation } from '../types/requests';
import { actions, run } from './nep';
import { policyApi } from '../services';

export function loadPolicy() {
  return run(
    Operation.Policy,
    () => policyApi.getPolicy(),
    (policy, dispatch) => dispatch(actions.policyLoaded(policy))
  );
}
