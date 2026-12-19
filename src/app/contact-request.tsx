import { useCallback, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text, appFontFamily } from '../../components/AppText';
import { useMockReports } from '../../components/MockReportProvider';
import { ItemVisual, ReportTypeBadge } from '../../components/ui';
import { colors } from '../../components/theme';

const suggestedMessage = '안녕하세요. 제 신고와 비슷해 보여 연락드려요. 물건의 특징을 확인할 수 있을까요?';

export default function ContactRequestScreen() {
  const { sourceReportId, candidateReportId } = useLocalSearchParams<{ sourceReportId: string; candidateReportId: string }>();
  const { reports, myReportIds, contactRequests, requestLoading, requestError, refreshReports, refreshContactRequests, createContactRequest } = useMockReports();
  const [message, setMessage] = useState(suggestedMessage);
  const [error, setError] = useState('');
  const [isSending, setIsSending] = useState(false);
  useFocusEffect(useCallback(() => {
    void refreshReports();
    void refreshContactRequests();
  }, [refreshReports, refreshContactRequests]));
  const source = reports.find((report) => report.id === sourceReportId);
  const candidate = reports.find((report) => report.id === candidateReportId);
  const existingRequest = contactRequests.find((request) =>
    request.direction === 'sent'
    && request.sourceReportId === sourceReportId
    && request.candidateReportId === candidateReportId
    && request.status !== 'rejected',
  );
  const canSend = Boolean(source && source.status === 'open' && myReportIds.includes(source.id)
    && candidate && candidate.status === 'open' && candidate.type !== source.type && !myReportIds.includes(candidate.id));

  const sendRequest = async () => {
    if (isSending) return;
    const trimmedMessage = message.trim();
    if (trimmedMessage.length < 5) {
      setError('상대가 확인할 수 있도록 요청 내용을 조금 더 적어주세요.');
      return;
    }
    if (!source || !candidate || !canSend) {
      setError('매칭 후보 정보를 확인할 수 없어요. 후보 목록에서 다시 선택해 주세요.');
      return;
    }
    setIsSending(true);
    try {
      await createContactRequest({
        sourceReportId: source.id,
        candidateReportId: candidate.id,
        message: trimmedMessage,
      });
      router.replace('/contact-requests');
    } catch {
      setError('요청을 보내지 못했어요. 메시지를 보존했으니 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel="뒤로">
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>PRIVATE REQUEST</Text>
            <Text style={styles.title}>연락 요청</Text>
          </View>
        </View>

        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {source && candidate ? (
            <View style={styles.matchSummary}>
              <View style={styles.itemColumn}>
                <Text style={styles.itemLabel}>내 {source.type === 'lost' ? '분실' : '습득'} 신고</Text>
                <ItemVisual report={source} size="compact" />
                <Text style={styles.itemName} numberOfLines={1}>{source.itemName}</Text>
              </View>
              <View style={styles.linkMark}><Text style={styles.linkGlyph}>↔</Text></View>
              <View style={styles.itemColumn}>
                <View style={styles.foundLabel}><Text style={styles.itemLabel}>{candidate.type === 'lost' ? '분실' : '습득'} 신고</Text><ReportTypeBadge type={candidate.type} /></View>
                <ItemVisual report={candidate} size="compact" />
                <Text style={styles.itemName} numberOfLines={1}>{candidate.itemName}</Text>
              </View>
            </View>
          ) : (
            <View style={styles.missingCard}>
              <Text style={styles.missingTitle}>매칭 후보를 찾을 수 없어요</Text>
              <Text style={styles.missingText}>후보 목록으로 돌아가 다시 선택해 주세요.</Text>
            </View>
          )}

          {existingRequest ? (
            <View style={styles.existingNotice}>
              <Text style={styles.noticeIcon}>✓</Text>
              <View style={styles.noticeCopy}>
                <Text style={styles.noticeTitle}>{existingRequest.status === 'accepted' ? '연락 요청이 수락됐어요' : '이미 요청을 보냈어요'}</Text>
                <Text style={styles.noticeBody}>{existingRequest.status === 'accepted' ? '요청함에서 전달 장소를 확인해 주세요.' : '답변이 오면 요청함에서 확인할 수 있어요.'}</Text>
              </View>
              <Pressable onPress={() => router.replace('/contact-requests')}><Text style={styles.noticeLink}>요청함 ›</Text></Pressable>
            </View>
          ) : (
            <>
              <View style={styles.sectionHeading}>
                <Text style={styles.sectionTitle}>짧은 메시지를 남겨주세요</Text>
                <Text style={styles.counter}>{message.length}/160</Text>
              </View>
              <TextInput
                value={message}
                onChangeText={(value) => { setMessage(value.slice(0, 160)); setError(''); }}
                placeholder="물건의 특징을 간단히 적어주세요."
                placeholderTextColor={colors.faint}
                multiline
                maxLength={160}
                textAlignVertical="top"
                style={styles.messageInput}
              />
              {error || requestError ? <Text style={styles.errorText}>{error || requestError}</Text> : null}

              <View style={styles.privacyNote}>
                <Text style={styles.privacyIcon}>i</Text>
                <Text style={styles.privacyText}>요청은 신고 작성자에게 전달돼요. 전화번호 같은 연락처는 적지 말고, 수락 후 전달 장소를 정해 주세요.</Text>
              </View>
            </>
          )}
          <View style={styles.bottomSpace} />
        </ScrollView>

        <View style={styles.bottomBar}>
          {existingRequest ? (
            <Pressable onPress={() => router.replace('/contact-requests')} style={({ pressed }) => [styles.submitButton, pressed && styles.pressed]}>
              <Text style={styles.submitText}>요청함 보기</Text><Text style={styles.submitArrow}>↗</Text>
            </Pressable>
          ) : (
            <Pressable onPress={sendRequest} disabled={!canSend || isSending || requestLoading} style={({ pressed }) => [styles.submitButton, (!canSend || isSending || requestLoading) && styles.disabledButton, pressed && styles.pressed]}>
              {isSending ? <><ActivityIndicator color="#FFFFFF" size="small" /><Text style={styles.submitText}>요청을 보내는 중</Text></> : <><Text style={styles.submitText}>비공개 연락 요청 보내기</Text><Text style={styles.submitArrow}>↗</Text></>}
            </Pressable>
          )}
          <Text style={styles.bottomHint}>상대가 수락하면 요청함에서 다음 단계를 확인할 수 있어요.</Text>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  flex: { flex: 1 },
  header: { alignItems: 'center', backgroundColor: colors.background, flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 11 },
  backButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1, height: 41, justifyContent: 'center', width: 41 },
  backGlyph: { color: colors.ink, fontSize: 30, lineHeight: 32, marginTop: -2 },
  headerCopy: { flex: 1, marginLeft: 11 },
  eyebrow: { color: colors.forest, fontSize: 10, fontWeight: '700', letterSpacing: 1.05 },
  title: { color: colors.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.5, marginTop: 3 },
  content: { paddingBottom: 12, paddingHorizontal: 20 },
  matchSummary: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 20, borderWidth: 1, flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingVertical: 16 },
  itemColumn: { alignItems: 'center', flex: 1, minWidth: 0 },
  itemLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  itemName: { color: colors.ink, fontSize: 12, fontWeight: '700', marginTop: 8, maxWidth: '100%' },
  foundLabel: { alignItems: 'center', flexDirection: 'row', gap: 5, marginBottom: 5 },
  linkMark: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 15, height: 30, justifyContent: 'center', marginHorizontal: 8, width: 30 },
  linkGlyph: { color: colors.forest, fontSize: 17, fontWeight: '700' },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10, marginTop: 29 },
  sectionTitle: { color: colors.ink, fontSize: 17, fontWeight: '700', letterSpacing: -0.3 },
  counter: { color: colors.faint, fontSize: 11 },
  messageInput: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, color: colors.ink, fontFamily: appFontFamily, fontSize: 14, lineHeight: 21, minHeight: 142, paddingHorizontal: 15, paddingTop: 14 },
  errorText: { color: colors.coral, fontSize: 12, fontWeight: '600', marginTop: 8 },
  privacyNote: { alignItems: 'flex-start', backgroundColor: colors.paper, borderRadius: 14, flexDirection: 'row', gap: 9, marginTop: 15, padding: 13 },
  privacyIcon: { alignItems: 'center', borderColor: colors.gold, borderRadius: 8, borderWidth: 1, color: colors.gold, fontSize: 10, fontWeight: '700', height: 16, lineHeight: 15, textAlign: 'center', width: 16 },
  privacyText: { color: colors.muted, flex: 1, fontSize: 11, lineHeight: 17 },
  existingNotice: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 15, flexDirection: 'row', gap: 10, marginTop: 18, padding: 14 },
  noticeIcon: { color: colors.forest, fontSize: 18, fontWeight: '800' },
  noticeCopy: { flex: 1 },
  noticeTitle: { color: colors.forestDark, fontSize: 13, fontWeight: '700' },
  noticeBody: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 3 },
  noticeLink: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  missingCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, marginTop: 14, padding: 22 },
  missingTitle: { color: colors.ink, fontSize: 15, fontWeight: '700' },
  missingText: { color: colors.muted, fontSize: 12, marginTop: 6 },
  bottomSpace: { height: 20 },
  bottomBar: { backgroundColor: colors.background, borderTopColor: colors.line, borderTopWidth: 1, paddingBottom: 9, paddingHorizontal: 20, paddingTop: 11 },
  submitButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 16, flexDirection: 'row', height: 52, justifyContent: 'center' },
  submitText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  submitArrow: { color: colors.lime, fontSize: 15, fontWeight: '700', marginLeft: 9 },
  disabledButton: { backgroundColor: colors.faint },
  bottomHint: { color: colors.muted, fontSize: 10, marginTop: 7, textAlign: 'center' },
  pressed: { opacity: 0.86 },
});
