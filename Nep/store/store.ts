import {
  configureStore,
  createSlice,
  type PayloadAction,
} from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";

const bears = createSlice({
  name: "bears",
  initialState: 0,
  reducers: {
    increasePopulation: (count) => count + 1,
    removeAllBears: () => 0,
    updateBears: (_, action: PayloadAction<number>) => action.payload,
  },
});

export const { increasePopulation, removeAllBears, updateBears } =
  bears.actions;
export const store = configureStore({ reducer: { bears: bears.reducer } });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
