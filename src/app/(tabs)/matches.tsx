import { router, useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EntranceView, ItemVisual, ReportTypeBadge, ScoreBadge, SectionHeading } from '../../../components/ui';
import { useMockReports } from '../../../components/MockReportProvider';
import { colors } from '../../../components/theme';

export default function MatchesScreen() {
  const { reports, matches, contactRequests, loading, loadError, refreshReports, refreshContactRequests } = useMockReports();
  useFocusEffect(useCallback(() => {
    void refreshReports();
    void refreshContactRequests();
  }, [refreshReports, refreshContactRequests]));
  const shownMatches = matches.filter((match) => reports.find((report) => report.id === match.reportId)?.type === 'lost');

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topline}>
          <View>
            <Text style={styles.eyebrow}>FIND YOUR THING</Text>
            <Text style={styles.title}>매칭 후보</Text>
          </View>
        </View>

        <View style={styles.introCard}>
          <View style={styles.introCopy}>
            <Text style={styles.introTitle}>분실 신고와 습득 신고를 비교해요</Text>
            <Text style={styles.introBody}>점수와 일치 항목을 확인하고 후보를 살펴보세요.</Text>
          </View>
        </View>

        <View style={styles.listHeading}>
          <SectionHeading title="확인해볼 후보" />
          <Text style={styles.count}>{shownMatches.length}개</Text>
        </View>

        <View style={styles.matchList}>
          {shownMatches.map((match, index) => {
            const source = reports.find((report) => report.id === match.reportId);
            const candidate = reports.find((report) => report.id === match.candidateReportId);
            if (!source || !candidate) return null;
            const outgoingRequest = contactRequests.find((request) =>
              request.direction === 'sent'
              && request.sourceReportId === source.id
              && request.candidateReportId === candidate.id
              && request.status !== 'rejected',
            );
            return (
              <EntranceView key={`${match.reportId}-${match.candidateReportId}`} delay={Math.min(index * 70, 210)} motionKey={shownMatches.length}>
              <View style={styles.matchCard}>
                <View style={styles.matchCardTop}>
                  <View style={styles.sourceLabel}><View style={styles.sourceDot} /><Text style={styles.sourceLabelText}>내 분실 신고와 비슷해요</Text></View>
                  <ScoreBadge score={match.score} />
                </View>
                <View style={styles.pairRow}>
                  <View style={styles.pairItem}>
                    <Text style={styles.pairLabel}>분실 신고</Text>
                    <ItemVisual report={source} size="compact" />
                    <Text style={styles.pairName} numberOfLines={1}>{source.itemName}</Text>
                    <Text style={styles.pairMeta} numberOfLines={1}>{source.color} · {source.location}</Text>
                  </View>
                  <View style={styles.connection}>
                    <View style={styles.connectionLine} />
                    <View style={styles.connectionCenter}><Text style={styles.connectionGlyph}>↔</Text></View>
                    <View style={styles.connectionLine} />
                  </View>
                  <View style={styles.pairItem}>
                    <View style={styles.foundTypeRow}><Text style={styles.pairLabel}>습득 신고</Text><ReportTypeBadge type="found" /></View>
                    <ItemVisual report={candidate} size="compact" />
                    <Text style={styles.pairName} numberOfLines={1}>{candidate.itemName}</Text>
                    <Text style={styles.pairMeta} numberOfLines={1}>{candidate.color} · {candidate.location}</Text>
                  </View>
                </View>
                <View style={styles.reasonsBox}>
                  <Text style={styles.reasonsTitle}>일치한 정보</Text>
                  <View style={styles.reasonsRow}>
                    {match.reasons.map((reason) => <View key={reason} style={styles.reasonChip}><Text style={styles.reasonCheck}>✓</Text><Text style={styles.reasonText}>{reason.replace(' 일치', '')}</Text></View>)}
                  </View>
                </View>
                <View style={styles.cardBottom}>
                  <Pressable onPress={() => router.push({ pathname: '/report/[id]', params: { id: source.id } })} style={({ pressed }) => [styles.detailButton, pressed && styles.pressed]}>
                    <Text style={styles.detailLink}>상세 보기</Text>
                  </Pressable>
                  {outgoingRequest ? (
                    <Pressable onPress={() => router.push('/contact-requests')} style={({ pressed }) => [styles.requestStatusButton, pressed && styles.pressed]}>
                      <Text style={styles.requestStatusText}>{outgoingRequest.status === 'accepted' ? '요청 수락됨' : '답변 기다리는 중'}  ›</Text>
                    </Pressable>
                  ) : (
                    <Pressable
                      onPress={() => router.push({ pathname: '/contact-request', params: { sourceReportId: source.id, candidateReportId: candidate.id } })}
                      style={({ pressed }) => [styles.contactButton, pressed && styles.pressed]}
                    >
                      <Text style={styles.contactButtonText}>연락 요청</Text>
                      <Text style={styles.contactButtonArrow}>↗</Text>
                    </Pressable>
                  )}
                </View>
                {index === 0 ? <View style={styles.recommended}><Text style={styles.recommendedText}>먼저 확인해보세요</Text></View> : null}
              </View>
              </EntranceView>
            );
          })}
          {shownMatches.length === 0 ? (
            <View style={styles.emptyCard}>
              <Text style={styles.emptySpark}>✦</Text>
              <Text style={styles.emptyTitle}>{loading ? '후보를 확인하는 중이에요' : loadError ? '후보를 불러오지 못했어요' : '아직 매칭 후보가 없어요'}</Text>
              <Text style={styles.emptyBody}>{loadError ?? (loading ? '잠시만 기다려 주세요.' : '내 분실 신고와 비슷한 습득 신고가 등록되면 여기에 표시돼요.')}</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.disclaimer}>
          <Text style={styles.disclaimerIcon}>ⓘ</Text>
          <Text style={styles.disclaimerText}>점수는 입력 정보의 일치도예요. 동일한 물건일 확률을 뜻하지 않으니 사진과 특징을 꼭 확인해 주세요.</Text>
        </View>
        <View style={{ height: 20 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { paddingBottom: 24, paddingHorizontal: 20 },
  topline: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 20, paddingTop: 12 },
  eyebrow: { color: colors.forest, fontSize: 11, fontWeight: '600', letterSpacing: 0.2 },
  title: { color: colors.ink, fontSize: 28, fontWeight: '700', letterSpacing: -0.7, marginTop: 5 },
  introCard: { alignItems: 'center', backgroundColor: colors.paper, borderRadius: 17, flexDirection: 'row', minHeight: 76, paddingHorizontal: 16, paddingVertical: 14 },
  introCopy: { flex: 1 },
  introTitle: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  introBody: { color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 5 },
  listHeading: { alignItems: 'center', flexDirection: 'row', marginTop: 7 },
  count: { color: colors.muted, fontSize: 12, marginLeft: 'auto', marginTop: 19 },
  matchList: { gap: 12 },
  matchCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, overflow: 'hidden', padding: 15, position: 'relative' },
  matchCardTop: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  sourceLabel: { alignItems: 'center', flexDirection: 'row', gap: 6 },
  sourceDot: { backgroundColor: colors.coral, borderRadius: 4, height: 7, width: 7 },
  sourceLabelText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  pairRow: { alignItems: 'center', flexDirection: 'row', marginTop: 16 },
  pairItem: { flex: 1, minWidth: 0 },
  pairLabel: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  pairName: { color: colors.ink, fontSize: 14, fontWeight: '700', marginTop: 8 },
  pairMeta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  foundTypeRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  connection: { alignItems: 'center', flexDirection: 'row', justifyContent: 'center', marginHorizontal: 9, width: 46 },
  connectionLine: { backgroundColor: colors.paperLine, flex: 1, height: 1 },
  connectionCenter: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 13, height: 26, justifyContent: 'center', width: 26 },
  connectionGlyph: { color: colors.forest, fontSize: 15, fontWeight: '700' },
  reasonsBox: { backgroundColor: colors.background, borderColor: colors.line, borderRadius: 14, borderWidth: 1, marginTop: 15, padding: 12 },
  reasonsTitle: { color: colors.muted, fontSize: 11, fontWeight: '700', marginBottom: 7 },
  reasonsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  reasonChip: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 8, borderWidth: 1, flexDirection: 'row', gap: 4, paddingHorizontal: 7, paddingVertical: 5 },
  reasonCheck: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  reasonText: { color: colors.ink, fontSize: 11, fontWeight: '600' },
  cardBottom: { alignItems: 'center', borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', justifyContent: 'space-between', marginTop: 13, paddingTop: 11 },
  detailButton: { paddingVertical: 9, paddingRight: 9 },
  detailLink: { color: colors.muted, fontSize: 11, fontWeight: '700' },
  contactButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 12, flexDirection: 'row', gap: 9, paddingHorizontal: 13, paddingVertical: 9 },
  contactButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  contactButtonArrow: { color: colors.lime, fontSize: 13, fontWeight: '700' },
  requestStatusButton: { backgroundColor: colors.limeSoft, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 9 },
  requestStatusText: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  chevron: { color: '#AAB3AA', fontSize: 20 },
  recommended: { backgroundColor: colors.lime, borderBottomLeftRadius: 8, left: 0, paddingHorizontal: 9, paddingVertical: 5, position: 'absolute', top: 0 },
  recommendedText: { color: colors.forestDark, fontSize: 11, fontWeight: '700' },
  emptyCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 22, borderWidth: 1, padding: 30 },
  emptySpark: { color: colors.forest, fontSize: 28 },
  emptyTitle: { color: colors.ink, fontSize: 14, fontWeight: '700', marginTop: 10 },
  emptyBody: { color: colors.muted, fontSize: 11, lineHeight: 17, marginTop: 7, textAlign: 'center' },
  disclaimer: { alignItems: 'flex-start', backgroundColor: colors.goldSoft, borderRadius: 14, flexDirection: 'row', gap: 8, marginTop: 16, padding: 12 },
  disclaimerIcon: { color: colors.gold, fontSize: 13, fontWeight: '700' },
  disclaimerText: { color: colors.muted, flex: 1, fontSize: 11, lineHeight: 16 },
  pressed: { opacity: 0.82, transform: [{ scale: 0.98 }] },
});
