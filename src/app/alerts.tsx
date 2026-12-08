import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { ProGate, SignInGate } from '@/components/SignInGate';
import { Button, Card, Label, Notice, NumberField, Screen, Segmented, T } from '@/components/ui';
import { formatSAR, KARATS, parseNumber, toArabicDigits, type Karat } from '@/core';
import { t } from '@/copy/ar';
import { registerPush } from '@/lib/push';
import { requireSupabase } from '@/lib/supabase';
import { colors, space } from '@/theme';

interface AlertRow {
  id: string;
  karat: Karat;
  target_sar_per_gram: number;
  direction: 'above' | 'below';
  active: boolean;
}

export default function AlertsScreen() {
  return (
    <Screen>
      <T variant="small">{t.alerts.subtitle}</T>
      <SignInGate>
        <ProGate>
          <Alerts />
        </ProGate>
      </SignInGate>
    </Screen>
  );
}

function Alerts() {
  const [rows, setRows] = useState<AlertRow[]>([]);
  const [karat, setKarat] = useState<Karat>(21);
  const [dir, setDir] = useState<'above' | 'below'>('below');
  const [target, setTarget] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data } = await requireSupabase()
      .from('price_alerts')
      .select('id,karat,target_sar_per_gram,direction,active')
      .order('created_at', { ascending: false });
    setRows((data ?? []).map((r) => ({ ...r, target_sar_per_gram: Number(r.target_sar_per_gram) })) as AlertRow[]);
  }, []);
  useEffect(() => {
    load();
  }, [load]);

  const add = async () => {
    const n = parseNumber(target);
    if (!n || n <= 0) return setErr(t.errors.invalid_price);
    setBusy(true);
    setErr(null);
    const pushed = await registerPush().catch(() => false);
    const { error } = await requireSupabase().from('price_alerts').insert({ karat, direction: dir, target_sar_per_gram: n });
    setBusy(false);
    if (error) return setErr(t.common.error);
    if (!pushed) setErr(t.alerts.permission);
    setTarget('');
    load();
  };

  const remove = async (id: string) => {
    await requireSupabase().from('price_alerts').delete().eq('id', id);
    load();
  };

  return (
    <>
      <Card>
        <Label>{t.check.karat}</Label>
        <Segmented accessibilityLabel={t.check.karat} options={KARATS.map((k) => ({ value: k, label: toArabicDigits(k) }))} value={karat} onChange={setKarat} />
        <Segmented
          accessibilityLabel="الاتجاه"
          options={[
            { value: 'below', label: t.alerts.below },
            { value: 'above', label: t.alerts.above },
          ]}
          value={dir}
          onChange={setDir}
        />
        <Label>{t.alerts.target}</Label>
        <NumberField value={target} onChangeText={setTarget} unit={t.common.sar} accessibilityLabel={t.alerts.target} />
        {err ? <Notice tone="warn">{err}</Notice> : null}
        <Button title={t.alerts.add} icon="notifications" onPress={add} loading={busy} />
      </Card>
      {rows.length === 0 ? <T variant="small">{t.alerts.none}</T> : null}
      {rows.map((r) => (
        <Card key={r.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, opacity: r.active ? 1 : 0.5 }}>
          <Ionicons name={r.direction === 'below' ? 'arrow-down-circle' : 'arrow-up-circle'} size={26} color={colors.gold} />
          <T style={{ flex: 1 }}>
            جرام {toArabicDigits(r.karat)} · {r.direction === 'below' ? t.alerts.below : t.alerts.above} {formatSAR(r.target_sar_per_gram)}
          </T>
          <Pressable onPress={() => remove(r.id)} accessibilityRole="button" accessibilityLabel="احذفي التنبيه" hitSlop={12}>
            <Ionicons name="trash-outline" size={22} color={colors.danger} />
          </Pressable>
        </Card>
      ))}
    </>
  );
}
