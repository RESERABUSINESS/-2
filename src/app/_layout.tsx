import {
  IBMPlexSansArabic_400Regular,
  IBMPlexSansArabic_500Medium,
  IBMPlexSansArabic_600SemiBold,
  IBMPlexSansArabic_700Bold,
  useFonts,
} from '@expo-google-fonts/ibm-plex-sans-arabic';
import { Ionicons } from '@expo/vector-icons';
import { DefaultTheme, ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { I18nManager, Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/hooks/auth';
import { DataProvider } from '@/hooks/data';
import { brandFontSources, colors, fonts } from '@/theme';

// التطبيق عربي بالكامل. على الجوال، إعداد expo-localization (forcesRTL) يطبّقه من أول تشغيل في الـ dev build.
if (Platform.OS !== 'web' && !I18nManager.isRTL) {
  I18nManager.allowRTL(true);
  I18nManager.forceRTL(true);
}

// نسخة الويب: الصفحة كلها RTL
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
  document.body.style.backgroundColor = colors.bg;
}

SplashScreen.preventAutoHideAsync().catch(() => {});

const theme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.card, text: colors.text, primary: colors.gold, border: colors.border },
};

export default function RootLayout() {
  const [loaded, error] = useFonts({
    IBMPlexSansArabic_400Regular,
    IBMPlexSansArabic_500Medium,
    IBMPlexSansArabic_600SemiBold,
    IBMPlexSansArabic_700Bold,
    ...brandFontSources,
    ...Ionicons.font,
  });

  useEffect(() => {
    if (loaded || error) SplashScreen.hideAsync().catch(() => {});
  }, [loaded, error]);

  if (!loaded && !error) return null;

  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <AuthProvider>
          <DataProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerTitleStyle: { fontFamily: fonts.semibold },
                headerBackButtonDisplayMode: 'minimal',
                contentStyle: { backgroundColor: colors.bg },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="auth" options={{ title: 'تسجيل الدخول', presentation: 'modal' }} />
              <Stack.Screen name="paywall" options={{ title: 'الاشتراك', presentation: 'modal' }} />
              <Stack.Screen name="alerts" options={{ title: 'تنبيه السعر' }} />
              <Stack.Screen name="vault/new" options={{ title: 'قطعة جديدة' }} />
              <Stack.Screen name="vault/[id]" options={{ title: 'القطعة' }} />
            </Stack>
          </DataProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
