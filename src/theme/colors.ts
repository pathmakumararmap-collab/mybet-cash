import { useColorScheme } from 'react-native';

import { useSettings } from '@/store/settings';

export type Palette = {
  bg: string;
  card: string;
  header: string;
  text: string;
  muted: string;
  border: string;
  subtle: string;
  input: string;
  /** Filled button background */
  brand: string;
  /** Brand-coloured text and icons on cards */
  brandText: string;
  brandSoft: string;
  onBrand: string;
  accent: string;
  green: string;
  greenSoft: string;
  greenStrong: string;
  red: string;
  redSoft: string;
  amber: string;
  amberSoft: string;
  overlay: string;
  dark: boolean;
};

export const light: Palette = {
  bg: '#F3F2F4',
  card: '#FFFFFF',
  header: '#EAE7EA',
  text: '#1E1A1D',
  muted: '#6B6268',
  border: '#E4DFDB',
  subtle: '#F0EBED',
  input: '#E8E5E8',
  brand: '#6E1430',
  brandText: '#6E1430',
  brandSoft: '#F6E9ED',
  onBrand: '#FFFFFF',
  accent: '#F2B233',
  green: '#17804A',
  greenSoft: '#E3F3E9',
  greenStrong: '#146B3E',
  red: '#C0262D',
  redSoft: '#FBE7E8',
  amber: '#8A5A00',
  amberSoft: '#FFF3D6',
  overlay: 'rgba(30, 26, 29, 0.55)',
  dark: false,
};

export const dark: Palette = {
  bg: '#141114',
  card: '#1F1B1F',
  header: '#1A1619',
  text: '#F3EFF1',
  muted: '#A99FA5',
  border: '#352E33',
  subtle: '#2A2429',
  input: '#2A2429',
  brand: '#8E1C3F',
  brandText: '#F0A3B8',
  brandSoft: '#3A1A25',
  onBrand: '#FFFFFF',
  accent: '#F2B233',
  green: '#4FC983',
  greenSoft: '#173523',
  greenStrong: '#6FD89A',
  red: '#FF7A80',
  redSoft: '#3D1C1F',
  amber: '#F2B233',
  amberSoft: '#3A2E12',
  overlay: 'rgba(0, 0, 0, 0.6)',
  dark: true,
};

export function useColors(): Palette {
  const theme = useSettings((s) => s.theme);
  const system = useColorScheme();
  if (theme === 'night') return dark;
  if (theme === 'day') return light;
  return system === 'dark' ? dark : light;
}

/**
 * Inter for English, Noto Sans Sinhala for Sinhala (it also covers Latin letters and digits,
 * so mixed text stays in one typeface). 'b' is SemiBold on purpose: titles and buttons look
 * cleaner at 600; only big amounts use 700.
 */
const inter = {
  r: 'Inter_400Regular',
  m: 'Inter_500Medium',
  s: 'Inter_600SemiBold',
  b: 'Inter_600SemiBold',
  x: 'Inter_700Bold',
} as const;

const sinhala = {
  r: 'NotoSansSinhala_400Regular',
  m: 'NotoSansSinhala_500Medium',
  s: 'NotoSansSinhala_600SemiBold',
  b: 'NotoSansSinhala_600SemiBold',
  x: 'NotoSansSinhala_700Bold',
} as const;

/** Numbers always use Inter: its tabular digits line up in both languages. */
export const numberFonts = inter;

export type Weight = keyof typeof inter;
export type FontSet = Record<Weight, string>;

/** Only the "mybet" wordmark uses the brand face. */
export const BRAND_FONT = 'Barlow_700Bold_Italic';

export function useFontSet(): FontSet {
  const lang = useSettings((s) => s.language);
  return lang === 'si' ? sinhala : inter;
}
