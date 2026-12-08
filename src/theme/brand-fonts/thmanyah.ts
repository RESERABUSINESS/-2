import type { BrandFonts } from './types';

// metro.config.js يختار هذا الملف بس على iOS وأندرويد، ولما الملفات الثلاثة موجودة في assets/fonts.
// ثمانية ما فيه SemiBold، فالعناوين والأرقام تاخذ Bold عشان تبقى واضحة.
export const brandFonts: BrandFonts | null = {
  sources: {
    ThmanyahSans_400Regular: require('../../../assets/fonts/ThmanyahSans-Regular.otf'),
    ThmanyahSans_500Medium: require('../../../assets/fonts/ThmanyahSans-Medium.otf'),
    ThmanyahSans_700Bold: require('../../../assets/fonts/ThmanyahSans-Bold.otf'),
  },
  families: {
    regular: 'ThmanyahSans_400Regular',
    medium: 'ThmanyahSans_500Medium',
    semibold: 'ThmanyahSans_700Bold',
    bold: 'ThmanyahSans_700Bold',
  },
};
