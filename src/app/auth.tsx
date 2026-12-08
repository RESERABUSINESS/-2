import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Button, Card, Label, Notice, Screen, T, TextField } from '@/components/ui';
import { normalizeSaudiPhone, parseNumber } from '@/core';
import { t } from '@/copy/ar';
import { requireSupabase } from '@/lib/supabase';

export default function AuthScreen() {
  const [phone, setPhone] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const send = async () => {
    const p = normalizeSaudiPhone(phone);
    if (!p) return setErr(t.auth.invalidPhone);
    setBusy(true);
    setErr(null);
    const { error } = await requireSupabase().auth.signInWithOtp({ phone: p });
    setBusy(false);
    if (error) return setErr(t.auth.failed);
    setSentTo(p);
  };

  const verify = async () => {
    const token = code.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660)).replace(/\D/g, '');
    if (token.length !== 6 || parseNumber(token) === null) return setErr(t.auth.invalidCode);
    setBusy(true);
    setErr(null);
    const { error } = await requireSupabase().auth.verifyOtp({ phone: sentTo!, token, type: 'sms' });
    setBusy(false);
    if (error) return setErr(t.auth.failed);
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen>
      <View>
        <T variant="title">{t.auth.title}</T>
        <T variant="small">{t.auth.subtitle}</T>
      </View>
      <Card>
        {!sentTo ? (
          <>
            <Label>{t.auth.phone}</Label>
            <TextField
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              textContentType="telephoneNumber"
              autoComplete="tel"
              placeholder={t.auth.phoneHint}
              accessibilityLabel={t.auth.phone}
              error={!!err}
            />
            {err ? <Notice tone="danger">{err}</Notice> : null}
            <Button title={t.auth.send} onPress={send} loading={busy} />
          </>
        ) : (
          <>
            <Label>{t.auth.code}</Label>
            <TextField
              value={code}
              onChangeText={setCode}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              maxLength={6}
              accessibilityLabel={t.auth.code}
              error={!!err}
            />
            {err ? <Notice tone="danger">{err}</Notice> : null}
            <Button title={t.auth.verify} onPress={verify} loading={busy} />
          </>
        )}
      </Card>
    </Screen>
  );
}
