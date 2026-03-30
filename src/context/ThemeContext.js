import React, { createContext, useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Themes } from '../theme/colors1';

export const ThemeContext = createContext(Themes.neutral);

export const ThemeProvider = ({ children }) => {
  const activeChild = useSelector(state => state.child.activeChild);

  const theme = useMemo(() => {
    if (!activeChild) return Themes.neutral;
    return activeChild.gender === 'Female'
      ? Themes.girl
      : activeChild.gender == 'Male' ? Themes.boy : Themes.boy;
  }, [activeChild]);

  return (
    <ThemeContext.Provider value={theme}>
      {children}
    </ThemeContext.Provider>
  );
};
