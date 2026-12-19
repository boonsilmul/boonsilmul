import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { MockReportProvider } from '../../components/MockReportProvider';
import { colors } from '../../components/theme';
import { ensureAnonymousUser } from '../../services/auth';

export default function RootLayout() {
  useEffect(() => {
    ensureAnonymousUser().catch((error: unknown) => {
      console.warn('익명 로그인에 실패했습니다.', error);
    });
  }, []);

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
