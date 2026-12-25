import { Platform } from 'react-native';

export const spacing = {
  xxs: 4,
  xs: 6,
  sm: 10,
  md: 14,
  lg: 16,
  xl: 20,
  xxl: 24,
};

export const radius = {
  xs: 8,
  sm: 10,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
};

export const sizes = {
  buttonSm: 38,
  buttonMd: 46,
  buttonLg: 50,
  actionBtn: 32,
  actionBtnMinWidth: 84,
  headerBtnMinWidth: 96,
  inputHeight: 48,
  inputMultilineMin: 96,
  chipHeight: 34,
  tagHeight: 26,
  iconBoxSm: 32,
  iconBoxMd: 36,
  iconBoxLg: 52,
  thumbWidth: 56,
  thumbHeight: 42,
  tabBarBaseHeight: 72,
};

export const typography = {
  heroTitle: { fontSize: 24, fontWeight: '800', letterSpacing: -0.3 },
  pageTitle: { fontSize: 24, fontWeight: '800', letterSpacing: -0.4 },
  pageSubtitle: { fontSize: 13, fontWeight: '400', lineHeight: 18 },
  sectionTitle: { fontSize: 17, fontWeight: '800', letterSpacing: -0.2 },
  sectionSubtitle: { fontSize: 12, fontWeight: '400', lineHeight: 17 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  statValue: { fontSize: 28, fontWeight: '800', letterSpacing: -0.5 },
  rowTitle: { fontSize: 14, fontWeight: '700' },
  rowSubtitle: { fontSize: 12, fontWeight: '400', lineHeight: 17 },
  label: { fontSize: 12, fontWeight: '700' },
  body: { fontSize: 14, fontWeight: '400', lineHeight: 20 },
  buttonSm: { fontSize: 12, fontWeight: '700' },
  buttonMd: { fontSize: 13, fontWeight: '700' },
  buttonLg: { fontSize: 14, fontWeight: '700' },
  chip: { fontSize: 12, fontWeight: '700' },
  tag: { fontSize: 11, fontWeight: '700' },
  caption: { fontSize: 11, fontWeight: '600' },
  micro: { fontSize: 10, fontWeight: '700' },
};

export function getShadow(theme, level = 'card') {
  if (level === 'none') {
    return {
      shadowColor: 'transparent',
      shadowOpacity: 0,
      shadowRadius: 0,
      shadowOffset: { width: 0, height: 0 },
      elevation: 0,
    };
  }
  const isLight = theme?.mode === 'light';
  if (level === 'button') {
    return {
      shadowColor: theme?.shadow || '#000',
      shadowOpacity: isLight ? 0.12 : 0.22,
      shadowRadius: 6,
      shadowOffset: { width: 0, height: 2 },
      elevation: 1,
    };
  }
  if (level === 'toast') {
    return {
      shadowColor: theme?.shadow || '#000',
      shadowOpacity: isLight ? 0.14 : 0.35,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 6 },
      elevation: Platform.OS === 'android' ? 6 : 4,
    };
  }
  return {
    shadowColor: theme?.shadow || '#000',
    shadowOpacity: isLight ? 0.07 : 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  };
}

export const darkColors = {
  mode: 'dark',
  bg: '#0F131A',
  surface: '#181D27',
  surface2: '#202734',
  line: '#323B4A',
  text: '#F3F6FA',
  muted: '#A0ACBD',
  blue: '#3B82D9',
  blueSoft: '#162A45',
  blueBorder: '#2C568C',
  green: '#2BA86D',
  greenSoft: '#143628',
  greenBorder: '#245B3F',
  amber: '#D59A22',
  amberSoft: '#3A2D0C',
  amberBorder: '#7A5B12',
  red: '#D64F55',
  redSoft: '#3E1D22',
  redBorder: '#6E3238',
  white: '#FFFFFF',
  inputBg: '#121821',
  placeholder: '#7C889B',
  primaryText: '#FFFFFF',
  secondaryText: '#E6EDF7',
  chipBg: '#202734',
  chipText: '#A8B4C6',
  chipSelectedBg: '#173152',
  chipSelectedText: '#EAF3FF',
  tagBlueBg: '#173152', tagBlueFg: '#D8EAFF',
  tagGreenBg: '#143628', tagGreenFg: '#8BE3B8',
  tagAmberBg: '#3A2D0C', tagAmberFg: '#FFD36A',
  tagRedBg: '#3E1D22', tagRedFg: '#FFB3B8',
  tagGrayBg: '#252C38', tagGrayFg: '#D8DFEA',
  avatarBg: '#162A45',
  avatarBorder: '#35527A',
  avatarText: '#DCEBFF',
  heroBg: '#4F67E8',
  heroSub: '#E8EDFF',
  heroEyebrow: 'rgba(255,255,255,0.78)',
  heroIconBg: 'rgba(255,255,255,0.16)',
  infoLabel: '#A0ACBD',
  tabActive: '#7DB7FF',
  tabInactive: '#8E9AAD',
  headerBg: '#181D27',
  errorCardBg: '#2A181A',
  errorCardBorder: '#6E3238',
  toastSuccessBorder: '#27895B',
  toastErrorBorder: '#B4232D',
  success: '#5BD39A',
  warning: '#F2C66A',
  danger: '#FF9B9B',
  shadow: '#000000',
};

export const lightColors = {
  mode: 'light',
  bg: '#F3F6FA',
  surface: '#FFFFFF',
  surface2: '#F6F9FC',
  line: '#DEE7F1',
  text: '#1F2D3D',
  muted: '#6F8093',
  blue: '#2F76E6',
  blueSoft: '#EAF2FF',
  blueBorder: '#BFD3F2',
  green: '#1FA06A',
  greenSoft: '#EAF8F1',
  greenBorder: '#BFE6CF',
  amber: '#D89A16',
  amberSoft: '#FFF8E3',
  amberBorder: '#F0D98A',
  red: '#DC4C4C',
  redSoft: '#FDECEC',
  redBorder: '#E9BABA',
  white: '#FFFFFF',
  inputBg: '#FBFCFE',
  placeholder: '#93A2B5',
  primaryText: '#FFFFFF',
  secondaryText: '#2B3C52',
  chipBg: '#F3F7FB',
  chipText: '#64778C',
  chipSelectedBg: '#EAF2FF',
  chipSelectedText: '#2468D6',
  tagBlueBg: '#EAF2FF', tagBlueFg: '#2F76E6',
  tagGreenBg: '#EAF8F1', tagGreenFg: '#1A8C5D',
  tagAmberBg: '#FFF7DD', tagAmberFg: '#B87D00',
  tagRedBg: '#FDECEC', tagRedFg: '#D14C4C',
  tagGrayBg: '#F1F5F9', tagGrayFg: '#64778C',
  avatarBg: '#EAF2FF',
  avatarBorder: '#D4E3F8',
  avatarText: '#2F76E6',
  heroBg: '#4F73E8',
  heroSub: '#EDF2FF',
  heroEyebrow: 'rgba(255,255,255,0.82)',
  heroIconBg: 'rgba(255,255,255,0.18)',
  infoLabel: '#6F8093',
  tabActive: '#2F76E6',
  tabInactive: '#8293A8',
  headerBg: '#FFFFFF',
  errorCardBg: '#FFF6F6',
  errorCardBorder: '#F0CACA',
  toastSuccessBorder: '#BFE6CF',
  toastErrorBorder: '#E9BABA',
  success: '#1FA06A',
  warning: '#B87D00',
  danger: '#D14C4C',
  shadow: '#7A8CA3',
};

export function getTheme(mode) {
  return mode === 'light' ? lightColors : darkColors;
}

// Backward-compatible static export (dark default) for any leftover imports.
export const colors = darkColors;
