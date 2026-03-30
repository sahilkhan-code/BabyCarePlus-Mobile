import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  children: [],
  activeChild: null,
};

const childSlice = createSlice({
  name: 'child',
  initialState,
  reducers: {
    setChildren(state, action) {
      state.children = action.payload;
    },
    setActiveChild(state, action) {
      state.activeChild = action.payload;
    },
  },
});

export const { setChildren, setActiveChild } = childSlice.actions;
export default childSlice.reducer;
