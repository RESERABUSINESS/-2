import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/tabs';
import { t } from '@/copy/ar';
import { colors, fonts } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
const icon =
  (on: IconName, off: IconName) =>
  ({ focused, color, size }: { focused: boolean; color: import("react-native").ColorValue; size: number }) => (
    <Ionicons name={focused ? on : off} color={String(color ?? "")} size={size} />
  );

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.muted,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.border, height: 64, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 12 },
      }}
    >
      <Tabs.Screen name="index" options={{ title: t.tabs.check, tabBarIcon: icon('scale', 'scale-outline') }} />
      <Tabs.Screen name="checklist" options={{ title: t.tabs.shop, tabBarIcon: icon('checkbox', 'checkbox-outline') }} />
      <Tabs.Screen name="invoice" options={{ title: t.tabs.invoice, tabBarIcon: icon('receipt', 'receipt-outline') }} />
      <Tabs.Screen name="vault" options={{ title: t.tabs.vault, tabBarIcon: icon('wallet', 'wallet-outline') }} />
    </Tabs>
  );
}
