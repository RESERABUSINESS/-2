import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';
import { env } from './env';

let configuredFor: string | null = null;

const apiKey = () => (Platform.OS === 'ios' ? env.rcIosKey : Platform.OS === 'android' ? env.rcAndroidKey : '');

/** الاشتراكات داخل التطبيق: أبل وقوقل بس. الويب ما يدعمها هنا */
export const purchasesAvailable = () => Platform.OS !== 'web' && apiKey().length > 0;

/** نربط RevenueCat بنفس id المستخدمة في Supabase عشان الـ webhook يعرف مين اشترك */
export async function ensurePurchases(userId: string): Promise<boolean> {
  if (!purchasesAvailable()) return false;
  if (configuredFor === userId) return true;
  if (configuredFor === null) {
    Purchases.configure({ apiKey: apiKey(), appUserID: userId });
  } else {
    await Purchases.logIn(userId);
  }
  configuredFor = userId;
  return true;
}

export const hasEntitlement = (info: CustomerInfo) => Boolean(info.entitlements.active[env.rcEntitlement]);

export async function loadPackages(): Promise<PurchasesPackage[]> {
  const o = await Purchases.getOfferings();
  return o.current?.availablePackages ?? [];
}

export async function buy(pkg: PurchasesPackage): Promise<'ok' | 'cancelled' | 'failed'> {
  try {
    const r = await Purchases.purchasePackage(pkg);
    return hasEntitlement(r.customerInfo) ? 'ok' : 'failed';
  } catch (e) {
    return (e as { userCancelled?: boolean }).userCancelled ? 'cancelled' : 'failed';
  }
}

export async function restore(): Promise<boolean> {
  return hasEntitlement(await Purchases.restorePurchases());
}
