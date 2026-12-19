import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { useDispatch, useSelector } from 'react-redux';

import { nepReducer, resetSession } from './nep';
import { monitorNearby } from './nearby';
import { cancelSessionRequests } from '../utils/api';
import { supabase } from '../utils/supabase';

const bears = createSlice({
  name: 'bears',
  initialState: 0,
  reducers: {
    increasePopulation: (count) => count + 1,
    removeAllBears: () => 0,
    updateBears: (_, action: PayloadAction<number>) => action.payload,
  },
});

export const { increasePopulation, removeAllBears, updateBears } = bears.actions;

export const store = configureStore({
  reducer: { bears: bears.reducer, nep: nepReducer },
});

let account: string | undefined;
let stopNearby: (() => void) | undefined;
supabase.auth.onAuthStateChange((event, session) => {
  const next = session?.user.id;

  if (event === 'SIGNED_OUT' || (account && account !== next)) {
    stopNearby?.();
    stopNearby = undefined;
    cancelSessionRequests();
    store.dispatch(resetSession());
  }

  account = next;
  if (next && !stopNearby) stopNearby = monitorNearby(next, store);
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
