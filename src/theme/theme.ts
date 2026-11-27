/**
 * Upgraded "Alabaster Linen & Velvet Ink" design system for 502 Card Arena.
 * Includes explicit font families and Android `includeFontPadding: false` text fixes
 * for crisp alignment across all pills, badges, cards, and buttons.
 */

export const Colors = {
  bg: '#F5F0E7',
  tableMatTop: '#EFE8DC',
  tableMatBottom: '#E3D8C6',
  tableMatBorder: '#D4C5AE',
  surface: '#FFFDF9',
  surfaceMuted: '#EDE5D7',
  surfaceWarm: '#FBF3E4',
  border: '#E1D5C3',
  borderStrong: '#CBBBA4',
  ink: '#1A202E',
  inkMuted: '#5D667A',
  inkSoft: '#8A91A3',
  indigo: '#1E2E57',
  indigoDark: '#14203F',
  indigoLight: '#EAEEF8',
  terracotta: '#C94536',
  terracottaLight: '#FCEBE8',
  sage: '#266E54',
  sageLight: '#E5F4ED',
  amber: '#C99024',
  amberLight: '#FCF2DC',
  goldTrim: '#D4A244',
  white: '#FFFFFF',
  overlay: 'rgba(18, 22, 34, 0.62)',
} as const;

export const Fonts = {
  display: 'Fraunces_700Bold',
  displayHeavy: 'Fraunces_800ExtraBold',
  medium: 'PlusJakartaSans_500Medium',
  semi: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  extraBold: 'PlusJakartaSans_800ExtraBold',
} as const;

/**
 * Prevents Android's extra vertical font padding from shifting centered pill/badge text.
 */
export const textFix = {
  includeFontPadding: false,
} as const;

export const Radii = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  xxl: 28,
  pill: 999,
} as const;

export const Shadows = {
  card: {
    shadowColor: '#161B28',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 8,
    elevation: 4,
  },
  soft: {
    shadowColor: '#161B28',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 5,
    elevation: 2,
  },
  raised: {
    shadowColor: '#1E2E57',
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 7,
  },
} as const;
