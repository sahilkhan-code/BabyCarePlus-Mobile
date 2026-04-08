import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useColorScheme } from 'react-native';
import { palettes } from '../theme/palette';

const THEME_MODE_KEY = 'APP_THEME_MODE';

const AppThemeContext = createContext({
  themeMode: 'system',
  resolvedMode: 'light',
  colors: palettes.light,
  setThemeMode: () => {},
  isDark: false,
});

let activePalette = palettes.light;

export const getActivePalette = () => activePalette;

export function AppThemeProvider({ children }) {
  const systemMode = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [themeMode, setThemeModeState] = useState('system');
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const loadTheme = async () => {
      try {
        const saved = await AsyncStorage.getItem(THEME_MODE_KEY);
        if (saved === 'light' || saved === 'dark' || saved === 'system') {
          setThemeModeState(saved);
        }
      } finally {
        setLoaded(true);
      }
    };
    loadTheme();
  }, []);

  const setThemeMode = async (mode) => {
    if (!mode || !['light', 'dark', 'system'].includes(mode)) return;
    setThemeModeState(mode);
    await AsyncStorage.setItem(THEME_MODE_KEY, mode);
  };

  const resolvedMode = themeMode === 'system' ? systemMode : themeMode;
  const colors = resolvedMode === 'dark' ? palettes.dark : palettes.light;
  activePalette = colors;

  const value = useMemo(
    () => ({
      themeMode,
      resolvedMode,
      colors,
      setThemeMode,
      isDark: resolvedMode === 'dark',
      loaded,
    }),
    [themeMode, resolvedMode, colors, loaded],
  );

  return (
    <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>
  );
}

export function useAppTheme() {
  return useContext(AppThemeContext);
}

export function useThemedStyles(styleFactory) {
  const { colors } = useAppTheme();
  return useMemo(() => styleFactory(colors), [colors, styleFactory]);
}
