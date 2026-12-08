import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { PriceHeader } from '@/components/PriceHeader';
import { SignInGate } from '@/components/SignInGate';
import { Button, Card, Disclaimer, Notice, Row, Screen, T } from '@/components/ui';
import { adviceFor, VerdictBanner } from '@/components/VerdictCard';
import {
  analyzeInvoice,
  formatGrams,
  formatSAR,
  REQUIRED_FIELDS,
  toArabicDigits,
  type InvoiceAnalysis,
  type InvoiceExtraction,
} from '@/core';
import { t } from '@/copy/ar';
import { useAuth } from '@/hooks/auth';
import { useData } from '@/hooks/data';
import { scanInvoice } from '@/lib/api';
import { pickImage, uploadPrivateImage, type PickSource } from '@/lib/storage';
import { colors, space } from '@/theme';

type State =
  | { k: 'idle' }
  | { k: 'busy' }
  | { k: 'done'; extraction: InvoiceExtraction; analysis: InvoiceAnalysis | null; imagePath: string; remaining: number | null }
  | { k: 'unreadable'; reason: string | null }
  | { k: 'quota' }
  | { k: 'error'; msg: string };

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export default function InvoiceScreen() {
  const { session } = useAuth();
  const { price, reference } = useData();
  const [state, setState] = useState<State>({ k: 'idle' });

  const run = async (source: PickSource) => {
    const uid = session?.user.id;
    if (!uid) return;
    const asset = await pickImage(source);
    if (!asset) return;
    setState({ k: 'busy' });
    try {
      const path = await uploadPrivateImage(uid, 'invoices', asset);
      const r = await scanInvoice(path);
      if (r.kind === 'ok') {
        const analysis =
          price && reference
            ? analyzeInvoice(r.extraction, price.sar_per_gram_24, reference.ranges, reference.verdict, todayISO())
            : null;
        setState({ k: 'done', extraction: r.extraction, analysis, imagePath: path, remaining: r.remainingFree });
      } else if (r.kind === 'unreadable') setState({ k: 'unreadable', reason: r.reason });
      else if (r.kind === 'quota') setState({ k: 'quota' });
      else if (r.kind === 'too_large') setState({ k: 'unreadable', reason: null });
      else setState({ k: 'error', msg: t.invoice.error });
    } catch {
      setState({ k: 'error', msg: t.invoice.error });
    }
  };

  return (
    <Screen header={<PriceHeader />}>
      <View>
        <T variant="title">{t.invoice.title}</T>
        <T variant="small">{t.invoice.subtitle}</T>
      </View>
      <SignInGate>
        {state.k === 'done' ? (
          <InvoiceResult s={state} onAgain={() => setState({ k: 'idle' })} />
        ) : (
          <Card>
            {state.k === 'unreadable' ? (
              <Notice tone="warn" icon="camera-outline">
                {t.invoice.unreadable}
                {state.reason ? `\n(${state.reason})` : ''}
              </Notice>
            ) : null}
            {state.k === 'error' ? <Notice tone="danger">{state.msg}</Notice> : null}
            {state.k === 'quota' ? (
              <>
                <Notice tone="warn">{t.invoice.quotaOut}</Notice>
                <Button title={t.paywall.subscribe} icon="star-outline" onPress={() => router.push('/paywall')} />
              </>
            ) : (
              <>
                <Button title={t.invoice.camera} icon="camera" onPress={() => run('camera')} loading={state.k === 'busy'} />
                <Button title={t.invoice.gallery} icon="images-outline" kind="secondary" onPress={() => run('library')} disabled={state.k === 'busy'} />
                {state.k === 'busy' ? <T variant="small" style={{ textAlign: 'center' }}>{t.invoice.reading}</T> : null}
              </>
            )}
          </Card>
        )}
      </SignInGate>
    </Screen>
  );
}

function InvoiceResult({ s, onAgain }: { s: Extract<State, { k: 'done' }>; onAgain: () => void }) {
  const a = s.analysis;
  const items = s.extraction.items;
  return (
    <>
      <Card>
        <T variant="h2">{t.invoice.fields.shop_name}: {s.extraction.shop.name ?? '—'}</T>
        {REQUIRED_FIELDS.map((f) => {
          const st = a?.fields[f];
          if (st === 'na') return null;
          const ok = st === 'present';
          return (
            <View key={f} style={st0.field} accessible accessibilityLabel={`${t.invoice.fields[f]}: ${ok ? t.invoice.present : t.invoice.missing}`}>
              <Ionicons name={ok ? 'checkmark-circle' : 'close-circle'} size={22} color={ok ? colors.fair : colors.danger} />
              <View style={{ flex: 1 }}>
                <T>{t.invoice.fields[f]}</T>
                {!ok ? <T variant="tiny" style={{ color: colors.danger }}>{t.invoice.missing} — {t.invoice.askBeforePay}</T> : null}
              </View>
            </View>
          );
        })}
      </Card>

      <Card>
        <T variant="h2">{t.invoice.mathTitle}</T>
        {a && a.mismatches.length === 0 ? (
          <Notice icon="checkmark-circle">{t.invoice.mathOk}</Notice>
        ) : (
          a?.mismatches.map((m, i) => (
            <Notice key={i} tone="danger">
              {t.invoice.mismatch[m.kind](formatSAR(m.expected), formatSAR(m.stated))}
            </Notice>
          ))
        )}
      </Card>

      <Card>
        <T variant="h2">{t.invoice.recompute}</T>
        {!a ? <Notice tone="warn">{t.price.unavailable}</Notice> : null}
        {a?.dateDiffers ? <Notice tone="warn">{t.invoice.oldInvoice}</Notice> : null}
        {items.length > 1 ? <T variant="small">{t.invoice.multiItems}</T> : null}
        {a?.itemChecks.map((c) => (
          <View key={c.index} style={{ gap: space.sm }}>
            {items.length > 1 ? (
              <T variant="h2" style={{ fontSize: 16 }}>
                {toArabicDigits(c.index + 1)}. {items[c.index].description ?? ''}
              </T>
            ) : null}
            <VerdictBanner verdict={c.verdict.verdict} advice={adviceFor(c.verdict)} />
            <Row label={t.result.netWeight} value={formatGrams(c.breakdown.netWeightG)} />
            <Row label={t.result.goldValue} value={formatSAR(c.breakdown.goldValue)} />
            {c.breakdown.premium < 0 ? (
              <Row label={t.result.belowGold} value={formatSAR(-c.breakdown.premium)} />
            ) : c.stoneType === 'precious' ? (
              <Row label={t.result.premiumStone} value={formatSAR(c.breakdown.premium)} />
            ) : (
              <Row label={t.result.making} value={formatSAR(c.breakdown.makingPerGram)} />
            )}
          </View>
        ))}
        {a?.recomputeBlocked ? <Notice tone="warn">{t.invoice.cantRecompute}</Notice> : null}
        <Disclaimer />
      </Card>

      {s.remaining !== null ? <T variant="small">{t.invoice.quotaLeft(toArabicDigits(s.remaining))}</T> : null}
      <Button
        title={t.invoice.saveToVault}
        icon="wallet-outline"
        kind="secondary"
        onPress={() => router.push({ pathname: '/vault/new', params: { invoicePath: s.imagePath, fromInvoice: JSON.stringify(s.extraction) } })}
      />
      <Button title={t.invoice.again} icon="refresh" kind="ghost" onPress={onAgain} />
    </>
  );
}

const st0 = StyleSheet.create({
  field: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
});
