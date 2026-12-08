// خط الهوية الاختياري (ثمانية). ملفاته ما تنرفع على git لأن ترخيصه يمنع إعادة توزيعه، وشوفي README.
export type BrandFonts = {
  /** أسماء الخط زي ما تنحمّل في useFonts ← ملف الخط */
  sources: Record<string, number>;
  families: { regular: string; medium: string; semibold: string; bold: string };
};
