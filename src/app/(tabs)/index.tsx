import { useMemo, useRef, useState } from 'react';
import { View, type ScrollView } from 'react-native';
import { PriceHeader } from '@/components/PriceHeader';
import { Button, Card, Label, Notice, NumberField, Screen, Segmented, T } from '@/components/ui';
import { VerdictCard } from '@/components/VerdictCard';
import {
  computePrice,
  findRange,
  ITEM_TYPES,
  judge,
  KARATS,
  parseNumber,
  toArabicDigits,
  type ItemType,
  type Karat,
  type PriceBreakdown,
  type PriceCheckError,
  type StoneType,
  type VerdictResult,
  type MakingRange,
} from '@/core';
import { t } from '@/copy/ar';
import { useData } from '@/hooks/data';
import { space } from '@/theme';

type Result = { breakdown: PriceBreakdown; verdict: VerdictResult; range: MakingRange | null; stoneType: StoneType };

export default function CheckScreen() {
  const { price, reference, referenceStatus } = useData();
  const [karat, setKarat] = useState<Karat>(21);
  const [itemType, setItemType] = useState<ItemType>('general');
  const [weight, setWeight] = useState('');
  const [hasStones, setHasStones] = useState(false);
  const [stoneWeight, setStoneWeight] = useState('');
  const [stoneType, setStoneType] = useState<Exclude<StoneType, 'none'>>('non_precious');
  const [quoted, setQuoted] = useState('');
  const [vatIncluded, setVatIncluded] = useState(true);
  const [error, setError] = useState<PriceCheckError | 'no_reference' | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const types = useMemo(() => ITEM_TYPES.filter((x) => x !== 'bullion' || karat === 24), [karat]);

  const onKarat = (k: Karat) => {
    setKarat(k);
    if (k !== 24 && itemType === 'bullion') setItemType('general');
    setResult(null);
  };

  const submit = () => {
    setResult(null);
    const st: StoneType = hasStones ? stoneType : 'none';
    const r = computePrice(
      {
        karat,
        itemType,
        totalWeightG: parseNumber(weight) ?? NaN,
        stoneWeightG: hasStones ? (parseNumber(stoneWeight) ?? NaN) : 0,
        stoneType: st,
        quotedPrice: parseNumber(quoted) ?? NaN,
        priceIncludesVat: vatIncluded,
      },
      price?.sar_per_gram_24 ?? 0,
    );
    if (!r.ok) return setError(r.error);
    if (!reference) return setError('no_reference');
    setError(null);
    const range = findRange(reference.ranges, karat, itemType);
    setResult({
      breakdown: r.breakdown,
      verdict: judge(r.breakdown, st, range, reference.verdict),
      range,
      stoneType: st,
    });
  };

  const reset = () => {
    setWeight('');
    setStoneWeight('');
    setQuoted('');
    setHasStones(false);
    setResult(null);
    setError(null);
  };

  const errText =
    error === 'no_reference'
      ? referenceStatus === 'loading'
        ? t.common.loading
        : t.price.unavailable
      : error
        ? t.errors[error]
        : null;

  return (
    <Screen header={<PriceHeader />}>
      <View>
        <T variant="title">{t.check.title}</T>
        <T variant="small">{t.check.subtitle}</T>
      </View>

      <Card>
        <View>
          <Label>{t.check.karat}</Label>
          <Segmented
            accessibilityLabel={t.check.karat}
            options={KARATS.map((k) => ({ value: k, label: toArabicDigits(k) }))}
            value={karat}
            onChange={onKarat}
          />
        </View>

        <View>
          <Label>{t.check.itemType}</Label>
          <Segmented
            accessibilityLabel={t.check.itemType}
            options={types.map((x) => ({ value: x, label: t.itemTypes[x] }))}
            value={itemType}
            onChange={(v) => {
              setItemType(v);
              setResult(null);
            }}
          />
        </View>

        <View>
          <Label hint={t.check.weightHint}>{t.check.weight}</Label>
          <NumberField
            accessibilityLabel={t.check.weight}
            value={weight}
            onChangeText={setWeight}
            unit={t.common.gram}
            placeholder="٠٫٠٠"
            error={error === 'invalid_weight'}
          />
        </View>

        <View>
          <Label>{t.check.hasStones}</Label>
          <Segmented
            accessibilityLabel={t.check.hasStones}
            options={[
              { value: 'no', label: t.check.no },
              { value: 'yes', label: t.check.yes },
            ]}
            value={hasStones ? 'yes' : 'no'}
            onChange={(v) => setHasStones(v === 'yes')}
          />
        </View>

        {hasStones ? (
          <>
            <View>
              <Label>{t.check.stoneWeight}</Label>
              <NumberField
                accessibilityLabel={t.check.stoneWeight}
                value={stoneWeight}
                onChangeText={setStoneWeight}
                unit={t.common.gram}
                placeholder="٠٫٠٠"
                error={error === 'invalid_stone_weight' || error === 'stones_exceed_total'}
              />
            </View>
            <View>
              <Label>{t.check.stoneType}</Label>
              <Segmented
                accessibilityLabel={t.check.stoneType}
                options={[
                  { value: 'non_precious', label: t.check.nonPrecious },
                  { value: 'precious', label: t.check.precious },
                ]}
                value={stoneType}
                onChange={setStoneType}
              />
            </View>
          </>
        ) : null}

        <View>
          <Label>{t.check.price}</Label>
          <NumberField
            accessibilityLabel={t.check.price}
            value={quoted}
            onChangeText={setQuoted}
            unit={t.check.priceUnit}
            placeholder="٠"
            error={error === 'invalid_price'}
          />
          <View style={{ height: space.sm }} />
          <Segmented
            accessibilityLabel="الضريبة"
            options={[
              { value: 'inc', label: t.check.vatIncluded },
              { value: 'exc', label: t.check.vatExcluded },
            ]}
            value={vatIncluded ? 'inc' : 'exc'}
            onChange={(v) => setVatIncluded(v === 'inc')}
          />
        </View>

        {errText ? <Notice tone="danger">{errText}</Notice> : null}
        <Button title={t.check.submit} icon="search" onPress={submit} />
      </Card>

      {result ? (
        <>
          <VerdictCard {...result} />
          <Button title={t.check.reset} kind="secondary" icon="refresh" onPress={reset} />
        </>
      ) : null}
    </Screen>
  );
}
