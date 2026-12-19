import { useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text } from '../../components/AppText';
import { Mascot } from '../../components/Mascot';
import { colors, radius } from '../../components/theme';
import { getAuthErrorMessage } from '../../services/auth';
import { signInWithGoogle } from '../../services/googleSignIn';

export default function SignInScreen() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const submitting = useRef(false);

  async function submit() {
    if (submitting.current) return;
    submitting.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const signedIn = await signInWithGoogle();
      if (!signedIn) setNotice('구글 로그인을 취소했어요. 준비되면 다시 시작해 주세요.');
    } catch (cause) {
      setError(getAuthErrorMessage(cause));
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.brandLine}>
          <View style={styles.brandMark}><Text style={styles.brandMarkText}>다</Text></View>
          <Text style={styles.brandName}>다시만나</Text>
        </View>

        <View style={styles.hero}>
          <View style={styles.heroCopy}>
            <Text style={styles.heroTitle}>잃어버린 물건,{ '\n' }다시 만나는 시작.</Text>
            <Text style={styles.heroDescription}>캠퍼스의 작은 단서를 함께 모아요.</Text>
          </View>
          <View style={styles.mascotHalo} />
          <Mascot variant="happy" width={106} height={116} style={styles.heroMascot} />
        </View>

        <View style={styles.formCard}>
          <Text style={styles.formTitle}>구글 계정으로 시작해요</Text>
          <Text style={styles.formDescription}>내 신고와 매칭 소식을{ '\n' }하나의 계정으로 편하게 확인해요.</Text>

          <Pressable
            accessibilityLabel="Google로 계속하기"
            accessibilityRole="button"
            accessibilityState={{ disabled: busy, busy }}
            disabled={busy}
            onPress={() => { void submit(); }}
            style={({ pressed }) => [styles.googleButton, (pressed || busy) && styles.pressed]}
          >
            {busy ? <ActivityIndicator color={colors.forest} size="small" /> : (
              <Image source={require('../../assets/google-logo.png')} accessible={false} style={styles.googleLogo} />
            )}
            <Text style={styles.googleButtonText}>{busy ? '구글 로그인 중이에요' : 'Google로 계속하기'}</Text>
          </Pressable>

          {error ? <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
          {notice ? <View accessibilityLiveRegion="polite" style={styles.noticeBox}><Text style={styles.noticeText}>{notice}</Text></View> : null}

          <Text style={styles.signupHint}>처음 이용하면 구글 계정으로 자동 가입돼요.</Text>
        </View>

        <View style={styles.noteCard}>
          <View style={styles.noteMark}><Text style={styles.noteMarkText}>다</Text></View>
          <View style={styles.noteCopy}>
            <Text style={styles.noteTitle}>내 물건의 소식을 이어서</Text>
            <Text style={styles.noteDescription}>같은 구글 계정으로 로그인하면 기기가 바뀌어도 내 신고를 확인할 수 있어요.</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { alignSelf: 'center', flexGrow: 1, maxWidth: 480, paddingBottom: 28, paddingHorizontal: 22, paddingTop: 14, width: '100%' },
  brandLine: { alignItems: 'center', flexDirection: 'row', gap: 9, marginBottom: 22 },
  brandMark: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 11, height: 33, justifyContent: 'center', width: 33 },
  brandMarkText: { color: colors.surface, fontSize: 17, fontWeight: '800' },
  brandName: { color: colors.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.5 },
  hero: { backgroundColor: colors.forest, borderRadius: radius.large, justifyContent: 'center', minHeight: 192, overflow: 'hidden', padding: 20 },
  heroCopy: { maxWidth: '78%', zIndex: 2 },
  heroTitle: { color: '#FFF9EF', fontSize: 25, fontWeight: '800', letterSpacing: -0.8, lineHeight: 35 },
  heroDescription: { color: '#E1E9DE', fontSize: 11, lineHeight: 17, marginTop: 10 },
  mascotHalo: { backgroundColor: '#FFFFFF17', borderRadius: 70, bottom: 12, height: 125, position: 'absolute', right: -8, width: 125 },
  heroMascot: { bottom: 4, position: 'absolute', right: 3 },
  formCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: radius.large, borderWidth: 1, marginTop: 22, padding: 22 },
  formTitle: { color: colors.ink, fontSize: 21, fontWeight: '800', letterSpacing: -0.55 },
  formDescription: { color: colors.muted, fontSize: 13, lineHeight: 21, marginBottom: 26, marginTop: 10 },
  googleButton: { alignItems: 'center', backgroundColor: '#FFFFFF', borderColor: '#747775', borderRadius: radius.pill, borderWidth: 1, flexDirection: 'row', gap: 12, justifyContent: 'center', minHeight: 52, paddingHorizontal: 16, paddingVertical: 14 },
  googleLogo: { height: 20, width: 20 },
  googleButtonText: { color: '#1F1F1F', fontSize: 14, fontWeight: '500' },
  pressed: { opacity: 0.7 },
  errorBox: { backgroundColor: colors.coralSoft, borderRadius: radius.small, marginTop: 16, padding: 12 },
  errorText: { color: '#914636', fontSize: 12, lineHeight: 19 },
  noticeBox: { backgroundColor: colors.limeSoft, borderRadius: radius.small, marginTop: 16, padding: 12 },
  noticeText: { color: colors.forestDark, fontSize: 12, lineHeight: 19 },
  signupHint: { color: colors.muted, fontSize: 11, lineHeight: 18, marginTop: 16, textAlign: 'center' },
  noteCard: { alignItems: 'flex-start', backgroundColor: colors.paper, borderRadius: radius.medium, flexDirection: 'row', gap: 12, marginTop: 18, padding: 16 },
  noteMark: { alignItems: 'center', backgroundColor: colors.caramelSoft, borderRadius: 11, height: 34, justifyContent: 'center', width: 34 },
  noteMarkText: { color: colors.forest, fontSize: 16, fontWeight: '800' },
  noteCopy: { flex: 1 },
  noteTitle: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  noteDescription: { color: colors.muted, fontSize: 11, lineHeight: 18, marginTop: 5 },
});
