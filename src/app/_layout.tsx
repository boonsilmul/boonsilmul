import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../../components/AuthProvider';
import { MockReportProvider } from '../../components/MockReportProvider';
import { colors } from '../../components/theme';
import { ErrorState, LoadingState } from '../../components/ui';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { session, loading, error, retry } = useAuth();

  if (loading || error) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.status}>
          {loading ? <LoadingState message="로그인 정보를 확인하고 있어요" /> : (
            <ErrorState title="로그인 정보를 확인하지 못했어요" description={error ?? undefined} onRetry={retry} />
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <MockReportProvider key={session?.user.id ?? 'signed-out'}>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="reports" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="contact-request" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="contact-requests" options={{ animation: 'slide_from_right' }} />
          <Stack.Screen name="new-report" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="report/[id]" options={{ animation: 'slide_from_right' }} />
        </Stack.Protected>
        <Stack.Protected guard={!session}>
          <Stack.Screen name="sign-in" />
        </Stack.Protected>
        <Stack.Screen name="auth/callback" />
      </Stack>
    </MockReportProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  status: { flex: 1, justifyContent: 'center', padding: 24 },
});
