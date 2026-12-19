import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MockReportProvider } from '../../components/MockReportProvider';
import { colors } from '../../components/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <MockReportProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="reports" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="contact-request" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="contact-requests" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="new-report" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="report/[id]" options={{ animation: 'slide_from_right' }} />
        </Stack>
      </MockReportProvider>
    </SafeAreaProvider>
  );
}
