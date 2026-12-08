import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import {
  formatGrams,
  formatNumber,
  formatSAR,
  type MakingRange,
  type PriceBreakdown,
  type StoneType,
  type Verdict,
  type VerdictResult,
} from '@/core';
import { t } from '@/copy/ar';
import { colors, fonts, radius, space } from '@/theme';
import { Card, Disclaimer, Notice, Row, T, type IconName } from './ui';

export const verdictStyle: Record<Verdict, { color: string; bg: string; icon: IconName }> = {
  fair: { color: colors.fair, bg: colors.fairSoft, icon: 'checkmark-circle' },
  slightly_high: { color: colors.warn, bg: colors.warnSoft, icon: 'alert-circle' },
  high: { color: colors.warn, bg: colors.warnSoft, icon: 'trending-up' },
  suspicious: { color: colors.danger, bg: colors.dangerSoft, icon: 'warning' },
  stone_unknown: { color: colors.gold, bg: colors.goldSoft, icon: 'diamond-outline' },
  no_range: { color: colors.gold, bg: colors.goldSoft, icon: 'help-circle' },
};

export function adviceFor(v: VerdictResult): string {
  switch (v.verdict) {
    case 'fair':
      return t.advice.fair;
    case 'slightly_high':
    case 'high':
      return t.advice.reduce(formatNumber(v.targetMakingPerGram ?? 0, 0), formatSAR(v.targetTotal ?? 0, 0));
    case 'suspicious':
      return t.advice.suspicious;
    case 'stone_unknown':
      return t.advice.stone_unknown;
    case 'no_range':
      return t.advice.no_range;
  }
}

export function VerdictBanner({ verdict, advice }: { verdict: Verdict; advice: string }) {
  const vs = verdictStyle[verdict];
  return (
    <View
      style={[st.banner, { backgroundColor: vs.bg, borderColor: vs.color }]}
      accessible
      accessibilityLabel={`${t.verdict[verdict]}. ${advice}`}
    >
      <View style={st.bannerHead}>
        <Ionicons name={vs.icon} size={32} color={vs.color} />
        <T style={{ fontFamily: fonts.bold, fontSize: 24, lineHeight: 34, color: vs.color }}>{t.verdict[verdict]}</T>
      </View>
      <T>{advice}</T>
    </View>
  );
}

export function VerdictCard({
  breakdown: b,
  verdict,
  range,
  stoneType,
}: {
  breakdown: PriceBreakdown;
  verdict: VerdictResult;
  range: MakingRange | null;
  stoneType: StoneType;
}) {
  const precious = stoneType === 'precious';
  return (
    <Card>
      <VerdictBanner verdict={verdict.verdict} advice={adviceFor(verdict)} />
      <T variant="h2">{t.result.breakdown}</T>
      <Row label={t.result.netWeight} value={formatGrams(b.netWeightG)} />
      <Row label={t.result.goldValue} value={formatSAR(b.goldValue)} />
      {b.premium < 0 ? (
        <Row label={t.result.belowGold} value={formatSAR(-b.premium)} />
      ) : precious ? (
        <Row label={t.result.premiumStone} value={formatSAR(b.premium)} />
      ) : (
        <>
          <Row label={t.result.making} value={formatSAR(b.makingPerGram)} />
          <Row label={t.result.makingTotal} value={formatSAR(b.premium)} />
        </>
      )}
      <Row label={b.vatRate === 0 ? t.result.vatZero : t.result.vat} value={formatSAR(b.vat)} />
      <View style={st.divider} />
      <Row label={t.result.total} value={formatSAR(b.total)} strong />
      {range && !precious ? (
        <T variant="small">{t.result.normalRange(formatNumber(range.min, 0), formatNumber(range.max, 0))}</T>
      ) : null}
      {range?.isPlaceholder && !precious ? <Notice tone="warn">{t.result.placeholderRange}</Notice> : null}
      <Disclaimer />
    </Card>
  );
}

const st = StyleSheet.create({
  banner: { borderRadius: radius.md, borderWidth: 1.5, padding: space.lg, gap: space.sm },
  bannerHead: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  divider: { height: 1, backgroundColor: colors.border },
});
