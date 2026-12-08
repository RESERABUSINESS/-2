import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Image, Platform, View } from 'react-native';
import { Button, Card, Disclaimer, Notice, Row, Screen, T } from '@/components/ui';
import { formatDate, formatGrams, formatSAR, goldValue, netGoldWeight, toArabicDigits } from '@/core';
import { t } from '@/copy/ar';
import { useData } from '@/hooks/data';
import { signedUrl } from '@/lib/storage';
import { deleteVaultItem, getVaultItem, type VaultItem } from '@/lib/vault';
import { colors, radius, space } from '@/theme';

export default function VaultItemScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { price } = useData();
  const [item, setItem] = useState<VaultItem | null | undefined>(undefined);
  const [photos, setPhotos] = useState<{ item?: string | null; invoice?: string | null }>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    getVaultItem(id)
      .then(async (x) => {
        setItem(x);
        if (x) {
          setPhotos({
            item: x.item_photo_path ? await signedUrl(x.item_photo_path) : null,
            invoice: x.invoice_photo_path ? await signedUrl(x.invoice_photo_path) : null,
          });
        }
      })
      .catch(() => setItem(null));
  }, [id]);

  if (item === undefined) return <ActivityIndicator color={colors.gold} style={{ marginTop: 40 }} />;
  if (item === null) return <Screen><Notice tone="danger">{t.common.error}</Notice></Screen>;

  const net = netGoldWeight(item.total_weight_g, item.stone_weight_g);
  const doDelete = async () => {
    setBusy(true);
    try {
      await deleteVaultItem(item);
      router.back();
    } catch {
      setBusy(false);
    }
  };
  const confirmDelete = () => {
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(t.vault.deleteConfirm)) doDelete();
      return;
    }
    Alert.alert(t.vault.deleteConfirm, undefined, [
      { text: t.vault.cancel, style: 'cancel' },
      { text: t.vault.confirm, style: 'destructive', onPress: doDelete },
    ]);
  };

  return (
    <Screen>
      <T variant="title">{item.title || t.itemTypes[item.item_type]}</T>
      <Card>
        <Row label={t.check.karat} value={toArabicDigits(item.karat)} />
        <Row label={t.check.weight} value={formatGrams(item.total_weight_g)} />
        {item.stone_weight_g > 0 ? <Row label={t.check.stoneWeight} value={formatGrams(item.stone_weight_g)} /> : null}
        <Row label={t.result.netWeight} value={formatGrams(net)} />
        {item.purchase_price !== null ? <Row label={t.vault.bought} value={formatSAR(item.purchase_price)} /> : null}
        {item.purchase_date ? <Row label={t.vault.date} value={formatDate(item.purchase_date)} /> : null}
        {item.shop_name ? <Row label={t.vault.shop} value={item.shop_name} /> : null}
        <Row
          label={t.vault.valueToday}
          value={price ? formatSAR(goldValue(price.sar_per_gram_24, item.karat, net)) : '—'}
          strong
        />
        <T variant="tiny">{t.vault.totalValueNote}</T>
        <Disclaimer />
      </Card>
      {photos.item ? (
        <Card>
          <T variant="h2">{t.vault.itemPhoto}</T>
          <Image source={{ uri: photos.item }} style={{ width: '100%', aspectRatio: 1, borderRadius: radius.md }} resizeMode="cover" />
        </Card>
      ) : null}
      {photos.invoice ? (
        <Card>
          <T variant="h2">{t.vault.invoicePhoto}</T>
          <Image source={{ uri: photos.invoice }} style={{ width: '100%', aspectRatio: 3 / 4, borderRadius: radius.md }} resizeMode="contain" />
        </Card>
      ) : null}
      <View style={{ height: space.md }} />
      <Button title={t.vault.delete} icon="trash-outline" kind="secondary" onPress={confirmDelete} loading={busy} />
    </Screen>
  );
}
