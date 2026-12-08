import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatNumber, formatTime } from '@/core';
import { t } from '@/copy/ar';
import { useData } from '@/hooks/data';
import { colors, fonts, space } from '@/theme';
import { T } from './ui';

/** شريط سعر جرام ٢٤ و٢١ ووقت آخر تحديث — فوق الشاشة الرئيسية دايماً */
export function PriceHeader() {
  const { price, priceStatus, priceFromDevice, refresh } = useData();

  if (priceStatus === 'not_configured') {
    return (
      <View style={[st.bar, { backgroundColor: colors.dangerSoft }]}>
        <T variant="small" style={{ color: colors.danger }}>{t.price.notConfigured}</T>
      </View>
    );
  }
  if (!price) {
    return (
      <Pressable style={st.bar} onPress={refresh} accessibilityRole="button">
        <T variant="small">{priceStatus === 'error' ? `${t.price.unavailable} ${t.price.retry}` : t.price.loading}</T>
      </Pressable>
    );
  }
  const stale = price.stale || priceFromDevice;
  return (
    <Pressable
      style={st.bar}
      onPress={refresh}
      accessibilityRole="button"
      accessibilityLabel={`${t.price.g24} ${formatNumber(price.sar_per_gram_24)} ريال، ${t.price.g21} ${formatNumber(price.sar_per_gram_21)} ريال`}
    >
      <View style={st.prices}>
        <Cell label={t.price.g24} value={price.sar_per_gram_24} />
        <View style={st.sep} />
        <Cell label={t.price.g21} value={price.sar_per_gram_21} />
      </View>
      <View style={st.meta}>
        {stale ? <Ionicons name="cloud-offline-outline" size={14} color={colors.warn} /> : null}
        <T variant="tiny" style={stale ? { color: colors.warn } : undefined}>
          {stale ? t.price.stale + ' ' : ''}
          {t.price.updated} {formatTime(new Date(price.fetched_at))}
        </T>
      </View>
    </Pressable>
  );
}

function Cell({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ flex: 1 }}>
      <T variant="tiny">{label}</T>
      <T style={{ fontFamily: fonts.bold, fontSize: 18 }}>
        {formatNumber(value)} <T variant="tiny">ريال</T>
      </T>
    </View>
  );
}

const st = StyleSheet.create({
  bar: {
    backgroundColor: colors.goldSoft,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: 2,
  },
  prices: { flexDirection: 'row', alignItems: 'center', gap: space.md, width: '100%', maxWidth: 640, alignSelf: 'center' },
  sep: { width: 1, alignSelf: 'stretch', backgroundColor: colors.border },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 4, width: '100%', maxWidth: 640, alignSelf: 'center' },
});
