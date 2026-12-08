// Learn more https://docs.expo.dev/guides/customizing-metro
const { getDefaultConfig } = require('expo/metro-config');
const fs = require('fs');
const path = require('path');

const config = getDefaultConfig(__dirname);

// خط ثمانية: ترخيصه يسمح بتضمينه داخل تطبيق الجوال المبني، ويمنع رفعه أو إتاحته للتحميل
// (ومنها خطوط الويب). عشان كذا ملفاته في assets/fonts ما تنرفع على git، والويب دايماً على IBM Plex.
const FONT_DIR = path.join(__dirname, 'assets', 'fonts');
const FONT_FILES = ['ThmanyahSans-Regular.otf', 'ThmanyahSans-Medium.otf', 'ThmanyahSans-Bold.otf'];
const hasBrandFonts = FONT_FILES.every((f) => fs.existsSync(path.join(FONT_DIR, f)));
const BRAND = path.join(__dirname, 'src', 'theme', 'brand-fonts');

config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === 'ayar-brand-fonts') {
    const useBrand = hasBrandFonts && platform !== 'web';
    return { type: 'sourceFile', filePath: path.join(BRAND, useBrand ? 'thmanyah.ts' : 'none.ts') };
  }
  return context.resolveRequest(context, moduleName, platform);
};

module.exports = config;
