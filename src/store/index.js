import { configureStore } from '@reduxjs/toolkit';
import childReducer from '../store/slices/childSlice'

export const store = configureStore({
  reducer: {
    child: childReducer,
  },
});
