import { getActivePalette } from '../context/AppThemeContext';

// Legacy compatibility object. For fully reactive theming, consume useAppTheme().
const colors = new Proxy(
  {},
  {
    get: (_target, prop) => {
      const palette = getActivePalette();
      return palette[prop];
    },
  },
);

export default colors;
