import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from '@/copy/ar';
import { colors, fonts, radius, space, type } from '@/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function T({
  variant = 'body',
  style,
  ...rest
}: TextProps & { variant?: keyof typeof type; style?: StyleProp<TextStyle> }) {
  return <Text {...rest} style={[type[variant], s.text, style]} />;
}

export function Screen({ children, header }: { children: ReactNode; header?: ReactNode }) {
  return (
    <SafeAreaView style={s.screen} edges={['top']}>
      {header}
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Label({ children, hint }: { children: ReactNode; hint?: string }) {
  return (
    <View style={{ marginBottom: space.xs }}>
      <T variant="h2" style={{ fontSize: 16 }}>
        {children}
      </T>
      {hint ? <T variant="tiny">{hint}</T> : null}
    </View>
  );
}

export function NumberField({
  value,
  onChangeText,
  unit,
  placeholder,
  error,
  accessibilityLabel,
}: {
  value: string;
  onChangeText: (s: string) => void;
  unit?: string;
  placeholder?: string;
  error?: boolean;
  accessibilityLabel: string;
}) {
  return (
    <View style={[s.field, error && { borderColor: colors.danger }]}>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        keyboardType="decimal-pad"
        inputMode="decimal"
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        accessibilityLabel={accessibilityLabel}
        style={s.input}
      />
      {unit ? <T variant="small">{unit}</T> : null}
    </View>
  );
}

export function TextField(props: ComponentProps<typeof TextInput> & { error?: boolean }) {
  const { error, style, ...rest } = props;
  return (
    <View style={[s.field, error && { borderColor: colors.danger }]}>
      <TextInput placeholderTextColor={colors.muted} {...rest} style={[s.input, style]} />
    </View>
  );
}

export function Segmented<V extends string | number>({
  options,
  value,
  onChange,
  accessibilityLabel,
}: {
  options: { value: V; label: string }[];
  value: V | null;
  onChange: (v: V) => void;
  accessibilityLabel: string;
}) {
  return (
    <View style={s.segWrap} accessibilityRole="radiogroup" accessibilityLabel={accessibilityLabel}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable
            key={String(o.value)}
            onPress={() => onChange(o.value)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            style={[s.seg, on && s.segOn]}
          >
            <T style={[s.segText, on && { color: colors.white }]}>{o.label}</T>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Button({
  title,
  onPress,
  kind = 'primary',
  icon,
  loading,
  disabled,
}: {
  title: string;
  onPress: () => void;
  kind?: 'primary' | 'secondary' | 'ghost';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
}) {
  const primary = kind === 'primary';
  const fg = primary ? colors.white : colors.gold;
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityState={{ disabled: disabled || loading }}
      style={({ pressed }) => [
        s.btn,
        primary && { backgroundColor: colors.gold },
        kind === 'secondary' && { borderWidth: 1.5, borderColor: colors.gold, backgroundColor: colors.card },
        (pressed || disabled) && { opacity: 0.7 },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon ? <Ionicons name={icon} size={20} color={fg} /> : null}
          <T style={{ color: fg, fontFamily: fonts.semibold }}>{title}</T>
        </>
      )}
    </Pressable>
  );
}

export function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <View style={s.row}>
      <T variant={strong ? 'h2' : 'body'} style={{ flexShrink: 1 }}>
        {label}
      </T>
      <T variant="number" style={strong ? { fontSize: 18, fontFamily: fonts.bold } : undefined}>
        {value}
      </T>
    </View>
  );
}

export function Notice({ tone = 'info', icon, children }: { tone?: 'info' | 'warn' | 'danger'; icon?: IconName; children: ReactNode }) {
  const c = tone === 'danger' ? colors.danger : tone === 'warn' ? colors.warn : colors.gold;
  const bg = tone === 'danger' ? colors.dangerSoft : tone === 'warn' ? colors.warnSoft : colors.goldSoft;
  return (
    <View style={[s.notice, { backgroundColor: bg }]}>
      <Ionicons name={icon ?? (tone === 'info' ? 'information-circle' : 'alert-circle')} size={20} color={c} />
      <T variant="small" style={{ color: colors.text, flex: 1 }}>
        {children}
      </T>
    </View>
  );
}

export function Disclaimer() {
  return <T variant="tiny" style={{ marginTop: space.sm }}>{t.disclaimer}</T>;
}

export const s = StyleSheet.create({
  text: { writingDirection: 'rtl', textAlign: 'right' },
  screen: { flex: 1, backgroundColor: colors.bg },
  scroll: { padding: space.lg, paddingBottom: space.xxl * 2, gap: space.lg, width: '100%', maxWidth: 640, alignSelf: 'center' },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.border,
    gap: space.md,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    paddingHorizontal: space.md,
    minHeight: 52,
    gap: space.sm,
  },
  input: {
    flex: 1,
    fontFamily: fonts.medium,
    fontSize: 18,
    color: colors.text,
    textAlign: 'right',
    writingDirection: 'rtl',
    paddingVertical: space.sm,
  },
  segWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  seg: {
    minWidth: 64,
    minHeight: 44,
    paddingHorizontal: space.md,
    borderRadius: radius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
    flexGrow: 1,
  },
  segOn: { backgroundColor: colors.gold, borderColor: colors.gold },
  segText: { fontFamily: fonts.medium, textAlign: 'center' },
  btn: {
    minHeight: 54,
    borderRadius: radius.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
    paddingHorizontal: space.lg,
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.md },
  notice: { flexDirection: 'row', gap: space.sm, padding: space.md, borderRadius: radius.md, alignItems: 'flex-start' },
});
