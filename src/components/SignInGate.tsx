import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator } from 'react-native';
import { t } from '@/copy/ar';
import { useAuth } from '@/hooks/auth';
import { isConfigured } from '@/lib/env';
import { colors } from '@/theme';
import { Button, Card, Notice, T } from './ui';

/** يعرض المحتوى لو مسجلة دخول، وإلا يطلب التسجيل */
export function SignInGate({ children }: { children: ReactNode }) {
  const { session, ready } = useAuth();
  if (!isConfigured()) return <Notice tone="danger">{t.price.notConfigured}</Notice>;
  if (!ready) return <ActivityIndicator color={colors.gold} />;
  if (!session)
    return (
      <Card>
        <T>{t.auth.needed}</T>
        <Button title={t.auth.title} icon="log-in-outline" onPress={() => router.push('/auth')} />
      </Card>
    );
  return <>{children}</>;
}

/** يعرض المحتوى للمشتركات، وإلا يوجه للاشتراك */
export function ProGate({ children }: { children: ReactNode }) {
  const { isPro } = useAuth();
  if (isPro) return <>{children}</>;
  return (
    <Card>
      <T>{t.paywall.needed}</T>
      {t.paywall.lines.map((l) => (
        <T key={l} variant="small">• {l}</T>
      ))}
      <Button title={t.paywall.subscribe} icon="star-outline" onPress={() => router.push('/paywall')} />
    </Card>
  );
}
