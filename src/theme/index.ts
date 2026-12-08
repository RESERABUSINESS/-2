import type { TextStyle } from 'react-native';
import { brandFonts } from 'ayar-brand-fonts';

export const colors = {
  bg: '#FAF8F3',
  card: '#FFFFFF',
  text: '#1F1A14',
  muted: '#6B6358',
  border: '#E8E1D3',
  gold: '#B8872E',
  goldSoft: '#F3EAD7',
  fair: '#2E7D5B',
  fairSoft: '#E6F2EC',
  warn: '#C2410C',
  warnSoft: '#FBEBE3',
  danger: '#B42318',
  dangerSoft: '#FBE7E5',
  white: '#FFFFFF',
} as const;

const plexFonts = {
  regular: 'IBMPlexSansArabic_400Regular',
  medium: 'IBMPlexSansArabic_500Medium',
  semibold: 'IBMPlexSansArabic_600SemiBold',
  bold: 'IBMPlexSansArabic_700Bold',
};

/** خط ثمانية على الجوال لو ملفاته موجودة، وإلا IBM Plex Sans Arabic (شوفي metro.config.js) */
export const fonts: Readonly<typeof plexFonts> = brandFonts?.families ?? plexFonts;

/** ملفات خط الهوية اللي لازم تنحمّل مع IBM Plex */
export const brandFontSources = brandFonts?.sources ?? {};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

export const type: Record<'title' | 'h2' | 'body' | 'small' | 'tiny' | 'number', TextStyle> = {
  title: { fontFamily: fonts.bold, fontSize: 26, lineHeight: 38, color: colors.text },
  h2: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 28, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 26, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 22, color: colors.muted },
  tiny: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, color: colors.muted },
  number: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 26, color: colors.text },
};
