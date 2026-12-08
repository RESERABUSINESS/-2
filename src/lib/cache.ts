import AsyncStorage from '@react-native-async-storage/async-storage';

// كاش محلي عشان التطبيق يشتغل حتى لو النت ضعيف داخل المحل
export async function readCache<T>(key: string): Promise<{ value: T; savedAt: string } | null> {
  try {
    const raw = await AsyncStorage.getItem(`ayar:${key}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export async function writeCache<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(`ayar:${key}`, JSON.stringify({ value, savedAt: new Date().toISOString() }));
  } catch {
    // ما يوقف التطبيق
  }
}
