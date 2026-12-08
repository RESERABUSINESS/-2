import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { PriceHeader } from '@/components/PriceHeader';
import { ProGate, SignInGate } from '@/components/SignInGate';
import { Button, Card, Notice, Row, Screen, T } from '@/components/ui';
import { computeZakat, formatGrams, formatNumber, formatSAR, goldValue, netGoldWeight, toArabicDigits } from '@/core';
import { t } from '@/copy/ar';
import { useAuth } from '@/hooks/auth';
import { useData } from '@/hooks/data';
import { listVault, type VaultItem } from '@/lib/vault';
import { colors, space } from '@/theme';

export default function VaultScreen() {
  return (
    <Screen header={<PriceHeader />}>
      <T variant="title">{t.vault.title}</T>
      <SignInGate>
        <ProGate>
          <VaultContent />
        </ProGate>
        <SignOut />
      </SignInGate>
    </Screen>
  );
}

function SignOut() {
  const { signOut } = useAuth();
  return <Button title={t.auth.signOut} kind="ghost" onPress={signOut} />;
}

function VaultContent() {
  const { price } = useData();
  const [items, setItems] = useState<VaultItem[] | null>(null);
  const [err, setErr] = useState(false);

  useFocusEffect(
    useCallback(() => {
      listVault()
        .then((x) => {
          setItems(x);
          setErr(false);
        })
        .catch(() => setErr(true));
    }, []),
  );

  if (err) return <Notice tone="danger">{t.common.error}</Notice>;
  if (!items) return <ActivityIndicator color={colors.gold} />;

  const p24 = price?.sar_per_gram_24 ?? null;
  const pieces = items.map((i) => ({ karat: i.karat, netWeightG: netGoldWeight(i.total_weight_g, i.stone_weight_g) }));
  const zakat = p24 ? computeZakat(pieces, p24) : null;

  return (
    <>
      <Card>
        <T variant="small">{t.vault.totalValue}</T>
        <T variant="title">{zakat ? formatSAR(zakat.totalValue) : '—'}</T>
        <T variant="tiny">{t.vault.totalValueNote}</T>
      </Card>

      {items.length === 0 ? <Notice>{t.vault.empty}</Notice> : null}
      {items.map((i) => {
        const net = netGoldWeight(i.total_weight_g, i.stone_weight_g);
        return (
          <Pressable key={i.id} onPress={() => router.push(`/vault/${i.id}`)} accessibilityRole="button">
            <Card style={st.item}>
              <View style={st.badge}>
                <T style={{ color: colors.gold, fontSize: 18 }}>{toArabicDigits(i.karat)}</T>
              </View>
              <View style={{ flex: 1 }}>
                <T variant="h2" style={{ fontSize: 16 }}>{i.title || t.itemTypes[i.item_type]}</T>
                <T variant="small">
                  {formatGrams(net)}
                  {i.shop_name ? ` · ${i.shop_name}` : ''}
                </T>
              </View>
              <View>
                <T variant="tiny">{t.vault.valueToday}</T>
                <T variant="number">{p24 ? formatSAR(goldValue(p24, i.karat, net), 0) : '—'}</T>
              </View>
              <Ionicons name="chevron-back" size={18} color={colors.muted} />
            </Card>
          </Pressable>
        );
      })}

      <Button title={t.vault.add} icon="add-circle-outline" onPress={() => router.push('/vault/new')} />

      {zakat ? (
        <Card>
          <T variant="h2">{t.vault.zakat.title}</T>
          <Row label={t.vault.zakat.equivalent} value={`${formatNumber(zakat.equivalent24G)} جرام ٢٤`} />
          <Row label={t.vault.zakat.nisab} value={`${toArabicDigits(zakat.nisabG)} جرام ٢٤`} />
          {zakat.reachedNisab ? (
            <>
              <Notice icon="checkmark-circle">{t.vault.zakat.reached}</Notice>
              <Row label={t.vault.zakat.due} value={formatSAR(zakat.zakatDue)} strong />
            </>
          ) : (
            <Notice>{t.vault.zakat.notReached}</Notice>
          )}
          <T variant="tiny">{t.vault.zakat.note}</T>
          <T variant="tiny">{t.disclaimer}</T>
        </Card>
      ) : null}

      <Button title={t.alerts.title} icon="notifications-outline" kind="secondary" onPress={() => router.push('/alerts')} />
    </>
  );
}

const st = StyleSheet.create({
  item: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.goldSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
