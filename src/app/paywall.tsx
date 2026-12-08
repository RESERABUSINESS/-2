import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import { SignInGate } from '@/components/SignInGate';
import { Button, Card, Notice, Screen, T } from '@/components/ui';
import { t } from '@/copy/ar';
import { useAuth } from '@/hooks/auth';
import { buy, ensurePurchases, loadPackages, restore } from '@/lib/revenuecat';
import { colors, space } from '@/theme';

export default function Paywall() {
  return (
    <Screen>
      <T variant="title">{t.paywall.title}</T>
      <Card>
        {t.paywall.lines.map((l) => (
          <View key={l} style={{ flexDirection: 'row', gap: space.sm, alignItems: 'center' }}>
            <Ionicons name="checkmark-circle" size={22} color={colors.fair} />
            <T>{l}</T>
          </View>
        ))}
        <T variant="small">{t.paywall.free}</T>
      </Card>
      <SignInGate>
        <Purchase />
      </SignInGate>
    </Screen>
  );
}

function Purchase() {
  const { session, isPro, refreshEntitlement } = useAuth();
  const [pkgs, setPkgs] = useState<PurchasesPackage[] | null>(null);
  const [state, setState] = useState<'idle' | 'busy' | 'unavailable' | 'failed'>('idle');

  useEffect(() => {
    const uid = session?.user.id;
    if (!uid) return;
    ensurePurchases(uid)
      .then((ok) => (ok ? loadPackages() : Promise.reject()))
      .then((p) => (p.length ? setPkgs(p) : setState('unavailable')))
      .catch(() => setState('unavailable'));
  }, [session?.user.id]);

  // الـ webhook يحدّث قاعدة البيانات خلال ثواني؛ نتحقق كم مرة
  const waitForServer = async () => {
    for (let i = 0; i < 6; i++) {
      await refreshEntitlement();
      await new Promise((r) => setTimeout(r, 2000));
    }
  };

  const onBuy = async (p: PurchasesPackage) => {
    setState('busy');
    const r = await buy(p);
    if (r === 'ok') {
      await waitForServer();
      router.back();
    } else setState(r === 'cancelled' ? 'idle' : 'failed');
  };

  const onRestore = async () => {
    setState('busy');
    try {
      if (await restore()) {
        await waitForServer();
        router.back();
      } else setState('idle');
    } catch {
      setState('failed');
    }
  };

  if (isPro) return <Notice icon="checkmark-circle">{t.paywall.active}</Notice>;
  if (state === 'unavailable') return <Notice tone="warn">{t.paywall.unavailable}</Notice>;
  if (!pkgs) return <ActivityIndicator color={colors.gold} />;
  return (
    <>
      {state === 'failed' ? <Notice tone="danger">{t.common.error}</Notice> : null}
      {pkgs.map((p) => (
        <Button
          key={p.identifier}
          title={`${t.paywall.subscribe} · ${p.product.priceString}`}
          onPress={() => onBuy(p)}
          loading={state === 'busy'}
        />
      ))}
      <Button title={t.paywall.restore} kind="ghost" onPress={onRestore} disabled={state === 'busy'} />
    </>
  );
}
