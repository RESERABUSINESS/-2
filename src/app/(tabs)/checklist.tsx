import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, Notice, Screen, T } from '@/components/ui';
import { toArabicDigits } from '@/core';
import { t } from '@/copy/ar';
import { colors, radius, space } from '@/theme';

const KEY = 'ayar:checklist';
const steps = t.checklist.steps;

export default function ChecklistScreen() {
  const [done, setDone] = useState<boolean[]>(() => steps.map(() => false));

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((raw) => {
      try {
        const v = raw ? JSON.parse(raw) : null;
        if (Array.isArray(v) && v.length === steps.length) setDone(v.map(Boolean));
      } catch {}
    });
  }, []);

  const save = (v: boolean[]) => {
    setDone(v);
    AsyncStorage.setItem(KEY, JSON.stringify(v)).catch(() => {});
  };
  const toggle = (i: number) => save(done.map((d, j) => (j === i ? !d : d)));
  const count = done.filter(Boolean).length;

  return (
    <Screen>
      <View>
        <T variant="title">{t.checklist.title}</T>
        <T variant="small">{t.checklist.subtitle}</T>
      </View>

      <View style={st.progressWrap} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: count }}>
        <View style={[st.progress, { width: `${(count / steps.length) * 100}%` }]} />
      </View>
      <T variant="small">{t.checklist.done(toArabicDigits(count), toArabicDigits(steps.length))}</T>

      <Card style={{ gap: 0, padding: 0 }}>
        {steps.map((step, i) => (
          <Pressable
            key={step.title}
            onPress={() => toggle(i)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: done[i] }}
            style={[st.item, i > 0 && st.itemBorder]}
          >
            <Ionicons
              name={done[i] ? 'checkmark-circle' : 'ellipse-outline'}
              size={28}
              color={done[i] ? colors.fair : colors.muted}
            />
            <View style={{ flex: 1, gap: 2 }}>
              <T variant="h2" style={[{ fontSize: 16 }, done[i] && { color: colors.fair }]}>
                {toArabicDigits(i + 1)}. {step.title}
              </T>
              <T variant="small">{step.why}</T>
              {step.onlyIf ? <T variant="tiny" style={{ color: colors.gold }}>{t.checklist.optional}</T> : null}
            </View>
          </Pressable>
        ))}
      </Card>

      {count === steps.length ? <Notice icon="checkmark-done">{t.checklist.allDone}</Notice> : null}
      <Button title={t.checklist.reset} kind="secondary" icon="refresh" onPress={() => save(steps.map(() => false))} />
    </Screen>
  );
}

const st = StyleSheet.create({
  item: { flexDirection: 'row', gap: space.md, padding: space.lg, alignItems: 'flex-start' },
  itemBorder: { borderTopWidth: 1, borderTopColor: colors.border },
  progressWrap: { height: 8, borderRadius: radius.pill, backgroundColor: colors.goldSoft, overflow: 'hidden' },
  progress: { height: '100%', backgroundColor: colors.gold, borderRadius: radius.pill },
});
