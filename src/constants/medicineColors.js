import appColors from '../theme/colors';

export const colors = {
  mint: appColors.medMint,
  mintDark: appColors.medMintDark,
  mintLight: appColors.medMintLight,
  blue: appColors.medBlue,
  blueLight: appColors.medBlueLight,
  red: appColors.medRed,
  redLight: appColors.medRedLight,
  orange: appColors.medOrange,
  orangeLight: appColors.medOrangeLight,
  yellow: appColors.medYellow,
  yellowLight: appColors.medYellowLight,
  purple: appColors.medPurple,
  purpleLight: appColors.medPurpleLight,
  bg: appColors.medBg,
  white: appColors.whiteFF,
  t1: appColors.medText1,
  t2: appColors.medText2,
  t3: appColors.medText3,
  border: appColors.medBorder,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 32,
};

export const shadow = {
  card: {
    shadowColor: '#18243E',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.07,
    shadowRadius: 8,
    elevation: 3,
  },
  lift: {
    shadowColor: '#18243E',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.13,
    shadowRadius: 16,
    elevation: 8,
  },
};

export const medColors = ['#4F86F7', '#3ECFA3', '#FF6060', '#FF8C42', '#FFB830', '#9B8AFB'];

export const medEmoji = ['💧', '🍼', '🌡️', '🍊', '✨', '💜'];

export const getMedColor = (idx) => medColors[Number(idx || 0) % medColors.length];
export const getMedEmoji = (idx) => medEmoji[Number(idx || 0) % medEmoji.length];
