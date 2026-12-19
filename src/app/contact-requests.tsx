import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text, appFontFamily } from '../../components/AppText';
import { useMockReports } from '../../components/MockReportProvider';
import { formatDate, ItemVisual, ReportTypeBadge } from '../../components/ui';
import { colors, radius } from '../../components/theme';
import type { ContactRequest, ContactRequestStatus } from '../../components/reportTypes';

const statusLabels: Record<ContactRequestStatus, string> = {
  pending: '답변 대기',
  accepted: '요청 수락',
  rejected: '요청 거절',
};

export default function ContactRequestsScreen() {
  const { reports, contactRequests, requestLoading, requestError, refreshReports, refreshContactRequests, respondToContactRequest } = useMockReports();
  const [handoffInputs, setHandoffInputs] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const [busyDecision, setBusyDecision] = useState<Extract<ContactRequestStatus, 'accepted' | 'rejected'> | null>(null);
  useFocusEffect(useCallback(() => {
    void refreshReports();
    void refreshContactRequests();
  }, [refreshReports, refreshContactRequests]));
  const received = contactRequests.filter((request) => request.direction === 'received');
  const sent = contactRequests.filter((request) => request.direction === 'sent');

  const respond = async (request: ContactRequest, decision: Extract<ContactRequestStatus, 'accepted' | 'rejected'>) => {
    if (busyRequestId) return;
    if (decision === 'accepted') {
      const handoffLocation = handoffInputs[request.id]?.trim() ?? '';
      if (handoffLocation.length < 3) {
        setErrors((current) => ({ ...current, [request.id]: '상대와 만날 장소를 3자 이상 입력해 주세요.' }));
        return;
      }
      setBusyRequestId(request.id);
      setBusyDecision(decision);
      try {
        await respondToContactRequest(request.id, decision, handoffLocation);
        setErrors((current) => ({ ...current, [request.id]: '' }));
      } catch {
        setErrors((current) => ({ ...current, [request.id]: '응답을 저장하지 못했어요. 다시 시도해 주세요.' }));
      } finally {
        setBusyRequestId(null);
        setBusyDecision(null);
      }
    } else {
      setBusyRequestId(request.id);
      setBusyDecision(decision);
      try {
        await respondToContactRequest(request.id, decision);
        setErrors((current) => ({ ...current, [request.id]: '' }));
      } catch {
        setErrors((current) => ({ ...current, [request.id]: '응답을 저장하지 못했어요. 다시 시도해 주세요.' }));
      } finally {
        setBusyRequestId(null);
        setBusyDecision(null);
      }
    }
  };

  const renderRequest = (request: ContactRequest) => {
    const source = reports.find((report) => report.id === request.sourceReportId);
    const candidate = reports.find((report) => report.id === request.candidateReportId);
    const otherReport = request.direction === 'received' ? source : candidate;
    const isReceived = request.direction === 'received';

    return (
      <View key={request.id} style={styles.requestCard}>
        <View style={styles.cardTop}>
          <View style={styles.personRow}>
            <View style={styles.personAvatar}><Text style={styles.avatarText}>{isReceived ? '분' : '습'}</Text></View>
            <View style={styles.personCopy}>
              <Text style={styles.personLabel}>{request.counterpartLabel}</Text>
              <Text style={styles.dateLabel}>{source ? formatDate(source.date) : '날짜 확인 필요'} 요청</Text>
            </View>
          </View>
          <View style={[styles.statusBadge, styles[`statusBadge_${request.status}`]]}>
            <View style={[styles.statusDot, styles[`statusDot_${request.status}`]]} />
            <Text style={[styles.statusText, styles[`statusText_${request.status}`]]}>{statusLabels[request.status]}</Text>
          </View>
        </View>

        {otherReport ? (
          <Pressable onPress={() => router.push({ pathname: '/report/[id]', params: { id: otherReport.id } })} style={styles.relatedReport}>
            <ItemVisual report={otherReport} size="compact" />
            <View style={styles.relatedCopy}>
              <View style={styles.relatedLabel}><Text style={styles.relatedCaption}>관련 신고</Text><ReportTypeBadge type={otherReport.type} /></View>
              <Text style={styles.relatedName} numberOfLines={1}>{otherReport.itemName}</Text>
              <Text style={styles.relatedLocation} numberOfLines={1}>{otherReport.color} · {otherReport.location}</Text>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ) : null}

        <View style={styles.messageBox}>
          <Text style={styles.messageLabel}>요청 메시지</Text>
          <Text style={styles.messageText}>{request.message}</Text>
        </View>

        {request.status === 'pending' && isReceived ? (
          <View style={styles.responseBlock}>
            <Text style={styles.responseLabel}>수락 후 공유할 전달 장소</Text>
            <TextInput
              value={handoffInputs[request.id] ?? ''}
              onChangeText={(value) => {
                setHandoffInputs((current) => ({ ...current, [request.id]: value }));
                setErrors((current) => ({ ...current, [request.id]: '' }));
              }}
              placeholder="예: 인농관 1층 안내데스크"
              placeholderTextColor={colors.faint}
              style={styles.handoffInput}
              returnKeyType="done"
            />
            {errors[request.id] ? <Text style={styles.errorText}>{errors[request.id]}</Text> : null}
            <View style={styles.responseActions}>
              <Pressable disabled={busyRequestId !== null} onPress={() => respond(request, 'rejected')} style={({ pressed }) => [styles.rejectButton, busyRequestId !== null && styles.responseBusy, pressed && styles.pressed]}>
                {busyRequestId === request.id && busyDecision === 'rejected' ? <><ActivityIndicator color={colors.coral} size="small" /><Text style={styles.rejectText}>저장 중</Text></> : <Text style={styles.rejectText}>거절</Text>}
              </Pressable>
              <Pressable disabled={busyRequestId !== null} onPress={() => respond(request, 'accepted')} style={({ pressed }) => [styles.acceptButton, busyRequestId !== null && styles.responseBusy, pressed && styles.pressed]}>
                {busyRequestId === request.id && busyDecision === 'accepted' ? <><ActivityIndicator color="#FFFFFF" size="small" /><Text style={styles.acceptText}>저장 중</Text></> : <Text style={styles.acceptText}>수락하고 장소 전달</Text>}
              </Pressable>
            </View>
            <Text style={styles.privateHint}>요청자와 신고 작성자만 전달 장소를 확인할 수 있어요.</Text>
          </View>
        ) : request.status === 'accepted' ? (
          <View style={styles.handoffCard}>
            <Text style={styles.handoffTitle}>전달 장소 안내</Text>
            <Text style={styles.handoffLocation}>{request.handoffLocation ?? '장소를 확인해 주세요.'}</Text>
            <Text style={styles.handoffHint}>공개 댓글 없이 두 사람이 전달 방법을 정해요.</Text>
          </View>
        ) : request.status === 'rejected' ? (
          <View style={styles.rejectedNote}><Text style={styles.rejectedText}>이번 요청은 거절됐어요. 개인 연락처는 목록에 공개되지 않습니다.</Text></View>
        ) : (
          <View style={styles.pendingNote}><Text style={styles.pendingText}>요청을 보냈어요. 신고 작성자의 답변을 기다리는 중입니다.</Text></View>
        )}

        {request.demo ? <Text style={styles.demoTag}>화면 확인용 예시 요청</Text> : null}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel="뒤로">
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>PRIVATE CONNECTION</Text>
            <Text style={styles.title}>연락 요청함</Text>
          </View>
          <Text style={styles.totalCount}>{contactRequests.length}건</Text>
        </View>

        <Pressable onPress={requestError ? () => { void refreshContactRequests(); } : undefined} style={styles.demoNotice}>
          <Text style={styles.noticeIcon}>i</Text>
          <Text style={styles.noticeText}>{requestError ?? '요청 내용과 전달 장소는 두 당사자에게만 보여요.'}</Text>
        </Pressable>

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionTitle}>받은 요청</Text><Text style={styles.sectionCaption}>습득 신고에 도착한 연락 요청</Text></View>
          <Text style={styles.sectionCount}>{received.length}건</Text>
        </View>
        <View style={styles.requestList}>
          {received.map(renderRequest)}
          {received.length === 0 ? <EmptyNotice title={requestLoading ? '요청을 불러오는 중이에요' : requestError ? '요청을 불러오지 못했어요' : '받은 요청이 없어요'} body={requestError ?? '습득 신고에 도착한 연락 요청이 여기에 표시돼요.'} /> : null}
        </View>

        <View style={styles.sectionHeader}>
          <View><Text style={styles.sectionTitle}>보낸 요청</Text><Text style={styles.sectionCaption}>신고 작성자의 답변을 기다리고 있어요</Text></View>
          <Text style={styles.sectionCount}>{sent.length}건</Text>
        </View>
        <View style={styles.requestList}>
          {sent.map(renderRequest)}
          {sent.length === 0 ? <EmptyNotice title={requestLoading ? '요청을 불러오는 중이에요' : requestError ? '요청을 불러오지 못했어요' : '보낸 요청이 없어요'} body={requestError ?? '매칭 후보에서 연락 요청을 보내면 여기에 표시돼요.'} /> : null}
        </View>
        <View style={styles.bottomSpace} />
      </ScrollView>
    </SafeAreaView>
  );
}

function EmptyNotice({ title, body }: { title: string; body: string }) {
  return (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyMark}>⌕</Text>
      <View style={styles.emptyCopy}><Text style={styles.emptyTitle}>{title}</Text><Text style={styles.emptyBody}>{body}</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { paddingBottom: 18, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', paddingBottom: 18, paddingTop: 9 },
  backButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, height: 41, justifyContent: 'center', width: 41 },
  backGlyph: { color: colors.ink, fontSize: 29, lineHeight: 32, marginTop: -2 },
  headerCopy: { flex: 1, marginLeft: 12 },
  eyebrow: { color: colors.forest, fontSize: 10, fontWeight: '700', letterSpacing: 1 },
  title: { color: colors.ink, fontSize: 23, fontWeight: '800', letterSpacing: -0.5, marginTop: 3 },
  totalCount: { color: colors.forest, fontSize: 12, fontWeight: '700' },
  demoNotice: { alignItems: 'flex-start', backgroundColor: colors.paper, borderRadius: 13, flexDirection: 'row', gap: 9, padding: 12 },
  noticeIcon: { alignItems: 'center', borderColor: colors.gold, borderRadius: 8, borderWidth: 1, color: colors.gold, fontSize: 10, fontWeight: '700', height: 16, lineHeight: 15, textAlign: 'center', width: 16 },
  noticeText: { color: colors.muted, flex: 1, fontSize: 10, lineHeight: 15 },
  sectionHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 26 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.35 },
  sectionCaption: { color: colors.muted, fontSize: 11, marginTop: 4 },
  sectionCount: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  requestList: { gap: 10 },
  requestCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 19, borderWidth: 1, padding: 14 },
  cardTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  personRow: { alignItems: 'center', flexDirection: 'row', flex: 1, minWidth: 0 },
  personAvatar: { alignItems: 'center', backgroundColor: colors.caramelSoft, borderRadius: 13, height: 38, justifyContent: 'center', width: 38 },
  avatarText: { color: colors.caramel, fontSize: 13, fontWeight: '800' },
  personCopy: { flex: 1, marginLeft: 9 },
  personLabel: { color: colors.ink, fontSize: 13, fontWeight: '700' },
  dateLabel: { color: colors.faint, fontSize: 10, marginTop: 3 },
  statusBadge: { alignItems: 'center', borderRadius: radius.pill, flexDirection: 'row', gap: 5, paddingHorizontal: 9, paddingVertical: 6 },
  statusBadge_pending: { backgroundColor: colors.goldSoft },
  statusBadge_accepted: { backgroundColor: colors.limeSoft },
  statusBadge_rejected: { backgroundColor: colors.coralSoft },
  statusDot: { borderRadius: radius.pill, height: 5, width: 5 },
  statusDot_pending: { backgroundColor: colors.gold },
  statusDot_accepted: { backgroundColor: colors.forest },
  statusDot_rejected: { backgroundColor: colors.coral },
  statusText: { fontSize: 10, fontWeight: '700' },
  statusText_pending: { color: colors.gold },
  statusText_accepted: { color: colors.forest },
  statusText_rejected: { color: colors.coral },
  relatedReport: { alignItems: 'center', backgroundColor: colors.background, borderRadius: 13, flexDirection: 'row', gap: 10, marginTop: 13, padding: 9 },
  relatedCopy: { flex: 1, minWidth: 0 },
  relatedLabel: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  relatedCaption: { color: colors.faint, fontSize: 10 },
  relatedName: { color: colors.ink, fontSize: 13, fontWeight: '700', marginTop: 5 },
  relatedLocation: { color: colors.muted, fontSize: 10, marginTop: 3 },
  chevron: { color: colors.faint, fontSize: 21 },
  messageBox: { backgroundColor: colors.paper, borderRadius: 12, marginTop: 12, padding: 12 },
  messageLabel: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  messageText: { color: colors.ink, fontSize: 12, lineHeight: 18, marginTop: 5 },
  responseBlock: { marginTop: 14 },
  responseLabel: { color: colors.ink, fontSize: 11, fontWeight: '700', marginBottom: 7 },
  handoffInput: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 12, borderWidth: 1, color: colors.ink, fontFamily: appFontFamily, fontSize: 12, height: 45, paddingHorizontal: 12 },
  errorText: { color: colors.coral, fontSize: 10, fontWeight: '600', marginTop: 6 },
  responseActions: { flexDirection: 'row', gap: 8, marginTop: 10 },
  rejectButton: { alignItems: 'center', backgroundColor: colors.coralSoft, borderRadius: 12, justifyContent: 'center', minHeight: 43, paddingHorizontal: 16 },
  rejectText: { color: colors.coral, fontSize: 12, fontWeight: '700' },
  acceptButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 12, flex: 1, justifyContent: 'center', minHeight: 43, paddingHorizontal: 12 },
  responseBusy: { opacity: 0.65 },
  acceptText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  privateHint: { color: colors.faint, fontSize: 10, lineHeight: 14, marginTop: 8 },
  handoffCard: { backgroundColor: colors.limeSoft, borderRadius: 12, marginTop: 12, padding: 12 },
  handoffTitle: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  handoffLocation: { color: colors.ink, fontSize: 14, fontWeight: '700', marginTop: 5 },
  handoffHint: { color: colors.muted, fontSize: 10, marginTop: 4 },
  rejectedNote: { backgroundColor: colors.coralSoft, borderRadius: 11, marginTop: 12, padding: 11 },
  rejectedText: { color: colors.coral, fontSize: 11, lineHeight: 16 },
  pendingNote: { backgroundColor: colors.goldSoft, borderRadius: 11, marginTop: 12, padding: 11 },
  pendingText: { color: colors.gold, fontSize: 11, lineHeight: 16 },
  demoTag: { color: colors.faint, fontSize: 9, marginTop: 10, textAlign: 'right' },
  emptyCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, flexDirection: 'row', gap: 12, padding: 15 },
  emptyMark: { color: colors.faint, fontSize: 23 },
  emptyCopy: { flex: 1 },
  emptyTitle: { color: colors.ink, fontSize: 12, fontWeight: '700' },
  emptyBody: { color: colors.muted, fontSize: 10, lineHeight: 15, marginTop: 3 },
  bottomSpace: { height: 18 },
  pressed: { opacity: 0.84 },
});
