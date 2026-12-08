import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { SignInGate } from '@/components/SignInGate';
import { Button, Card, Label, Notice, NumberField, Screen, Segmented, T, TextField } from '@/components/ui';
import {
  isKarat,
  ITEM_TYPES,
  KARATS,
  parseISODate,
  parseNumber,
  toArabicDigits,
  type InvoiceExtraction,
  type ItemType,
  type Karat,
} from '@/core';
import { t } from '@/copy/ar';
import { useAuth } from '@/hooks/auth';
import { pickImage, uploadPrivateImage } from '@/lib/storage';
import { addVaultItem } from '@/lib/vault';
import { radius, space } from '@/theme';
import type { ImagePickerAsset } from 'expo-image-picker';

const str = (n: number | null | undefined) => (typeof n === 'number' && Number.isFinite(n) ? String(n) : '');

export default function NewVaultItem() {
  const params = useLocalSearchParams<{ invoicePath?: string; fromInvoice?: string }>();
  // تعبئة من الفاتورة لو جات منها (قطعة وحدة بس)
  const prefill = useMemo(() => {
    try {
      const inv = params.fromInvoice ? (JSON.parse(params.fromInvoice) as InvoiceExtraction) : null;
      const it = inv && inv.items.length === 1 ? inv.items[0] : null;
      return { inv, it };
    } catch {
      return { inv: null, it: null };
    }
  }, [params.fromInvoice]);

  const { session } = useAuth();
  const [title, setTitle] = useState(prefill.it?.description ?? '');
  const [karat, setKarat] = useState<Karat>(isKarat(prefill.it?.karat) ? (prefill.it!.karat as Karat) : 21);
  const [itemType, setItemType] = useState<ItemType>('general');
  const [weight, setWeight] = useState(
    str(prefill.it?.total_weight_g ?? (prefill.it?.gold_weight_g != null ? prefill.it.gold_weight_g + (prefill.it.stone_weight_g ?? 0) : null)),
  );
  const [stones, setStones] = useState(str(prefill.it?.stone_weight_g));
  const [priceStr, setPriceStr] = useState(str(prefill.inv?.items.length === 1 ? prefill.inv.total_with_vat : null));
  const [date, setDate] = useState(prefill.inv?.invoice_date ? toArabicDigits(prefill.inv.invoice_date) : '');
  const [shop, setShop] = useState(prefill.inv?.shop.name ?? '');
  const [photo, setPhoto] = useState<ImagePickerAsset | null>(null);
  const [invoicePhoto, setInvoicePhoto] = useState<ImagePickerAsset | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const save = async () => {
    const uid = session?.user.id;
    if (!uid) return;
    const w = parseNumber(weight);
    const sw = stones.trim() ? parseNumber(stones) : 0;
    const pp = priceStr.trim() ? parseNumber(priceStr) : null;
    const d = date.trim() ? parseISODate(date) : null;
    if (w === null || w <= 0) return setErr(t.errors.invalid_weight);
    if (sw === null) return setErr(t.errors.invalid_stone_weight);
    if (sw >= w) return setErr(t.errors.stones_exceed_total);
    if (priceStr.trim() && pp === null) return setErr(t.errors.invalid_price);
    if (date.trim() && !d) return setErr(t.vault.invalidDate);
    setErr(null);
    setBusy(true);
    try {
      const item_photo_path = photo ? await uploadPrivateImage(uid, 'vault', photo) : null;
      const invoice_photo_path = invoicePhoto
        ? await uploadPrivateImage(uid, 'vault', invoicePhoto)
        : params.invoicePath?.startsWith(`${uid}/`)
          ? params.invoicePath
          : null;
      await addVaultItem({
        title: title.trim() || null,
        karat,
        item_type: itemType,
        total_weight_g: w,
        stone_weight_g: sw,
        purchase_price: pp,
        purchase_date: d,
        shop_name: shop.trim() || null,
        item_photo_path,
        invoice_photo_path,
      });
      router.back();
    } catch {
      setErr(t.common.error);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen>
      <SignInGate>
        <Card>
          <View>
            <Label>{t.vault.pieceName}</Label>
            <TextField value={title} onChangeText={setTitle} accessibilityLabel={t.vault.pieceName} />
          </View>
          <View>
            <Label>{t.check.karat}</Label>
            <Segmented
              accessibilityLabel={t.check.karat}
              options={KARATS.map((k) => ({ value: k, label: toArabicDigits(k) }))}
              value={karat}
              onChange={(k) => {
                setKarat(k);
                if (k !== 24 && itemType === 'bullion') setItemType('general');
              }}
            />
          </View>
          <View>
            <Label>{t.check.itemType}</Label>
            <Segmented
              accessibilityLabel={t.check.itemType}
              options={ITEM_TYPES.filter((x) => x !== 'bullion' || karat === 24).map((x) => ({ value: x, label: t.itemTypes[x] }))}
              value={itemType}
              onChange={setItemType}
            />
          </View>
          <View>
            <Label hint={t.check.weightHint}>{t.check.weight}</Label>
            <NumberField value={weight} onChangeText={setWeight} unit={t.common.gram} accessibilityLabel={t.check.weight} />
          </View>
          <View>
            <Label>{t.check.stoneWeight}</Label>
            <NumberField value={stones} onChangeText={setStones} unit={t.common.gram} placeholder="٠" accessibilityLabel={t.check.stoneWeight} />
          </View>
          <View>
            <Label>{t.vault.purchasePrice}</Label>
            <NumberField value={priceStr} onChangeText={setPriceStr} unit={t.common.sar} accessibilityLabel={t.vault.purchasePrice} />
          </View>
          <View>
            <Label>{t.vault.date}</Label>
            <TextField value={date} onChangeText={setDate} placeholder={t.vault.datePh} accessibilityLabel={t.vault.date} />
          </View>
          <View>
            <Label>{t.vault.shop}</Label>
            <TextField value={shop} onChangeText={setShop} accessibilityLabel={t.vault.shop} />
          </View>
          <PhotoPicker label={t.vault.itemPhoto} value={photo} onChange={setPhoto} />
          {params.invoicePath && !invoicePhoto ? (
            <T variant="small">✓ {t.vault.invoicePhoto}</T>
          ) : (
            <PhotoPicker label={t.vault.invoicePhoto} value={invoicePhoto} onChange={setInvoicePhoto} />
          )}
          {err ? <Notice tone="danger">{err}</Notice> : null}
          <Button title={t.vault.save} icon="checkmark" onPress={save} loading={busy} />
        </Card>
      </SignInGate>
    </Screen>
  );
}

function PhotoPicker({ label, value, onChange }: { label: string; value: ImagePickerAsset | null; onChange: (a: ImagePickerAsset | null) => void }) {
  return (
    <View style={{ gap: space.sm }}>
      <Label>{label}</Label>
      {value ? <Image source={{ uri: value.uri }} style={{ width: 96, height: 96, borderRadius: radius.md }} /> : null}
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <View style={{ flex: 1 }}>
          <Button title={t.invoice.camera.replace('الفاتورة', '')} icon="camera-outline" kind="secondary" onPress={async () => onChange(await pickImage('camera'))} />
        </View>
        <View style={{ flex: 1 }}>
          <Button title={t.invoice.gallery} icon="images-outline" kind="secondary" onPress={async () => onChange(await pickImage('library'))} />
        </View>
      </View>
    </View>
  );
}
