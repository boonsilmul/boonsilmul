import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Mascot } from '../../../components/Mascot';
import { ErrorState, InlineErrorNotice, LoadingState, ReportCard } from '../../../components/ui';
import { useMockReports } from '../../../components/MockReportProvider';
import { colors, radius } from '../../../components/theme';
import { useAuth } from '../../../components/AuthProvider';
import { getAuthErrorMessage, signOut } from '../../../services/auth';

export default function MyReportsScreen() {
  const { session } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const { reports, myReportIds, matches, contactRequests, loading, loadError, requestError, refreshReports, refreshContactRequests } = useMockReports();
  useFocusEffect(useCallback(() => {
    void refreshReports();
    void refreshContactRequests();
  }, [refreshReports, refreshContactRequests]));
  const mine = myReportIds.map((id) => reports.find((report) => report.id === id)).filter((report) => report !== undefined);
  const openCount = mine.filter((report) => report.status === 'open').length;
  const returnedCount = mine.length - openCount;
  const pendingRequests = contactRequests.filter((request) => request.direction === 'received' && request.status === 'pending').length;

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
    } catch (error) {
      setSignOutError(getAuthErrorMessage(error));
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>MY ACTIVITY</Text>
            <Text style={styles.title}>내 신고</Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable style={styles.requestsButton} onPress={() => router.push('/contact-requests')}>
              <Text style={styles.requestsGlyph}>▤</Text>
              <Text style={styles.requestsButtonText}>요청함</Text>
              {pendingRequests > 0 ? <View style={styles.requestBadge}><Text style={styles.requestBadgeText}>{pendingRequests}</Text></View> : null}
            </Pressable>
            <Pressable style={styles.addButton} onPress={() => router.push('/new-report')}><Text style={styles.addGlyph}>＋</Text></Pressable>
          </View>
        </View>

        <View style={styles.accountCard}>
          <View style={styles.accountCopy}>
            <Text style={styles.accountLabel}>Google 계정</Text>
            <Text numberOfLines={1} style={styles.accountEmail}>{session?.user.email}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: signingOut, busy: signingOut }} disabled={signingOut} onPress={() => { void handleSignOut(); }} style={styles.signOutButton}>
            <Text style={styles.signOutText}>{signingOut ? '로그아웃 중' : '로그아웃'}</Text>
          </Pressable>
        </View>
        {signOutError ? <Text accessibilityRole="alert" style={styles.signOutError}>{signOutError}</Text> : null}

        <View style={styles.summaryCard}>
          <View style={styles.summaryTop}>
            <View><Text style={styles.summaryLabel}>이번에 등록한 신고</Text><Text style={styles.summaryTitle}>내 물건의 소식을 확인해요</Text></View>
          </View>
          <View style={styles.summaryStats}>
            <View style={styles.summaryStat}><Text style={styles.summaryNumber}>{openCount}</Text><Text style={styles.summaryCaption}>진행 중</Text></View>
            <View style={styles.summarySeparator} />
            <View style={styles.summaryStat}><Text style={styles.summaryNumber}>{returnedCount}</Text><Text style={styles.summaryCaption}>반환 완료</Text></View>
          </View>
        </View>

        {loadError && mine.length > 0 ? <InlineErrorNotice message={loadError} onRetry={() => { void refreshReports(); }} /> : null}
        {requestError ? <InlineErrorNotice message="연락 요청함을 불러오지 못했어요." onRetry={() => { void refreshContactRequests(); }} /> : null}

        <View style={styles.listHeader}>
          <Text style={styles.listTitle}>등록한 신고</Text>
          <Text style={styles.listCount}>{mine.length}건</Text>
        </View>
        {mine.length > 0 ? (
          <View style={styles.list}>
            {mine.map((report) => {
              const reportMatches = matches.filter((match) => match.reportId === report.id);
              return (
                <ReportCard
                  key={report.id}
                  report={report}
                  matchCount={reportMatches.length}
                  bestScore={reportMatches[0]?.score}
                  onPress={() => router.push({ pathname: '/report/[id]', params: { id: report.id } })}
                />
              );
            })}
          </View>
        ) : loading ? (
          <LoadingState message="내 신고를 불러오는 중이에요" />
        ) : loadError ? (
          <ErrorState title="내 신고를 불러오지 못했어요" description={loadError} onRetry={() => { void refreshReports(); }} />
        ) : (
          <View style={styles.emptyCard}>
            <Mascot variant="happy" width={86} height={90} style={styles.emptyMascot} />
            <Text style={styles.emptyTitle}>등록한 신고가 없어요</Text>
            <Text style={styles.emptyDescription}>분실했거나 주운 물건을 등록하면 이곳에서 진행 상황을 볼 수 있어요.</Text>
            <Pressable style={styles.emptyButton} onPress={() => router.push('/new-report')}><Text style={styles.emptyButtonText}>첫 신고 등록하기</Text><Text style={styles.emptyButtonArrow}>↗</Text></Pressable>
          </View>
        )}

        <View style={styles.noteCard}>
          <Text style={styles.noteIcon}>i</Text>
          <Text style={styles.noteText}>같은 구글 계정으로 로그인하면 등록한 신고를 이어서 확인할 수 있어요.</Text>
        </View>
        <View style={{ height: 22 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { paddingBottom: 24, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 20, paddingTop: 12 },
  eyebrow: { color: colors.forest, fontSize: 11, fontWeight: '600', letterSpacing: 0.2 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '700', letterSpacing: -0.7, marginTop: 5 },
  headerActions: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  requestsButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1, flexDirection: 'row', gap: 5, height: 42, paddingHorizontal: 10 },
  requestsGlyph: { color: colors.forest, fontSize: 13, fontWeight: '700' },
  requestsButtonText: { color: colors.ink, fontSize: 11, fontWeight: '700' },
  requestBadge: { alignItems: 'center', backgroundColor: colors.coral, borderRadius: radius.pill, height: 17, justifyContent: 'center', minWidth: 17, paddingHorizontal: 4 },
  requestBadgeText: { color: '#FFFFFF', fontSize: 9, fontWeight: '700' },
  addButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 15, height: 43, justifyContent: 'center', width: 43 },
  addGlyph: { color: colors.lime, fontSize: 25, lineHeight: 28 },
  accountCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, flexDirection: 'row', gap: 12, marginBottom: 14, padding: 14 },
  accountCopy: { flex: 1 },
  accountLabel: { color: colors.muted, fontSize: 10, marginBottom: 5 },
  accountEmail: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  signOutButton: { alignItems: 'center', borderColor: colors.line, borderRadius: 12, borderWidth: 1, justifyContent: 'center', minHeight: 44, paddingHorizontal: 12 },
  signOutText: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  signOutError: { color: '#914636', fontSize: 12, lineHeight: 18, marginBottom: 14 },
  summaryCard: { backgroundColor: colors.paper, borderRadius: 19, padding: 18 },
  summaryTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  summaryLabel: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  summaryTitle: { color: colors.ink, fontSize: 16, fontWeight: '700', marginTop: 5 },
  summaryStats: { alignItems: 'center', borderTopColor: colors.paperLine, borderTopWidth: 1, flexDirection: 'row', marginTop: 13, paddingTop: 12 },
  summaryStat: { alignItems: 'center', flexDirection: 'row', gap: 7 },
  summaryNumber: { color: colors.forest, fontSize: 16, fontWeight: '700' },
  summaryCaption: { color: colors.muted, fontSize: 12 },
  summarySeparator: { backgroundColor: colors.paperLine, height: 20, marginHorizontal: 16, width: 1 },
  listHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 26 },
  listTitle: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  listCount: { color: colors.muted, fontSize: 11 },
  list: { gap: 10 },
  emptyCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, paddingHorizontal: 22, paddingVertical: 24 },
  emptyMascot: { marginBottom: 2 },
  emptyTitle: { color: colors.ink, fontSize: 14, fontWeight: '700', marginTop: 4 },
  emptyDescription: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 7, textAlign: 'center' },
  emptyButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: radius.medium, flexDirection: 'row', gap: 8, marginTop: 18, paddingHorizontal: 17, paddingVertical: 12 },
  emptyButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  emptyButtonArrow: { color: colors.lime, fontSize: 13, fontWeight: '700' },
  noteCard: { alignItems: 'flex-start', backgroundColor: colors.paper, borderRadius: 13, flexDirection: 'row', gap: 9, marginTop: 15, padding: 12 },
  noteIcon: { alignItems: 'center', borderColor: colors.muted, borderRadius: 8, borderWidth: 1, color: colors.muted, fontSize: 11, fontWeight: '700', height: 15, lineHeight: 14, textAlign: 'center', width: 15 },
  noteText: { color: colors.muted, flex: 1, fontSize: 11, lineHeight: 16 },
});
