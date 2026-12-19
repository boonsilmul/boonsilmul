import { Tabs } from 'expo-router';
import { AppText as Text, appFontFamily } from '../../../components/AppText';
import { colors } from '../../../components/theme';

const TabGlyph = ({ glyph, focused }: { glyph: string; focused: boolean }) => (
  <Text style={{ color: focused ? colors.forest : colors.faint, fontSize: 20, fontWeight: focused ? '800' : '500', lineHeight: 24 }}>
    {glyph}
  </Text>
);

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.faint,
        tabBarLabelStyle: { fontFamily: appFontFamily, fontSize: 11, fontWeight: '600', marginTop: 2 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: 72,
          paddingBottom: 9,
          paddingTop: 8,
        },
      }}
    >
      <Tabs.Screen name="index" options={{ title: '홈', tabBarIcon: ({ focused }) => <TabGlyph glyph="⌂" focused={focused} /> }} />
      <Tabs.Screen name="matches" options={{ title: '매칭', tabBarIcon: ({ focused }) => <TabGlyph glyph="✦" focused={focused} /> }} />
      <Tabs.Screen name="my-reports" options={{ title: '내 신고', tabBarIcon: ({ focused }) => <TabGlyph glyph="▤" focused={focused} /> }} />
    </Tabs>
  );
}
