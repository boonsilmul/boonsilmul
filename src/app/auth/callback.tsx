import { Redirect, router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '../../../components/AppText';
import { useAuth } from '../../../components/AuthProvider';
import { Mascot } from '../../../components/Mascot';
import { colors } from '../../../components/theme';
import { LoadingState } from '../../../components/ui';
import { completeGoogleSignIn, getAuthErrorMessage } from '../../../services/auth';

WebBrowser.maybeCompleteAuthSession();

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{ code?: string; error?: string; error_code?: string }>();
  const code = typeof params.code === 'string' ? params.code : null;
  const callbackError = params.error_code ?? params.error;
  const { session } = useAuth();
  const [result, setResult] = useState<{ code: string; error: string } | null>(null);
  const inputError = callbackError ? getAuthErrorMessage({ code: callbackError }) : !code ? '구글 로그인 결과를 받지 못했어요. 로그인을 다시 시작해 주세요.' : null;
  const error = inputError ?? (result?.code === code ? result?.error : null);

  useEffect(() => {
    let active = true;
    if (session || callbackError || !code) return;
    completeGoogleSignIn(code).catch((cause: unknown) => {
      if (active) setResult({ code, error: getAuthErrorMessage(cause) });
    });
    return () => { active = false; };
  }, [callbackError, code, session]);

  // The auth provider switches accounts as soon as the code exchange succeeds.
  // Do not exchange the single-use code again if navigation remounts this screen.
  if (session) return <Redirect href="/" />;

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.content}>
        {error ? (
          <View style={styles.card}>
            <Mascot variant="curious" width={88} height={96} />
            <Text style={styles.title}>구글 로그인을 확인해 주세요</Text>
            <Text accessibilityRole="alert" style={styles.description}>{error}</Text>
            <Pressable accessibilityRole="button" onPress={() => router.replace('/sign-in')} style={styles.button}>
              <Text style={styles.buttonText}>로그인으로 돌아가기</Text>
            </Pressable>
          </View>
        ) : <LoadingState message="구글 로그인을 마무리하고 있어요" />}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { alignSelf: 'center', flex: 1, justifyContent: 'center', maxWidth: 480, padding: 24, width: '100%' },
  card: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 24, borderWidth: 1, padding: 24 },
  title: { color: colors.ink, fontSize: 18, fontWeight: '700', marginTop: 18, textAlign: 'center' },
  description: { color: colors.muted, fontSize: 13, lineHeight: 21, marginTop: 12, textAlign: 'center' },
  button: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 14, justifyContent: 'center', marginTop: 24, minHeight: 50, paddingHorizontal: 20 },
  buttonText: { color: colors.surface, fontSize: 13, fontWeight: '700' },
});
