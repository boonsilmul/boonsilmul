import { useCallback, useState } from 'react';
import { useLocalSearchParams, router, useFocusEffect } from 'expo-router';
import { ActivityIndicator, Image, Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { AppText as Text } from '../../../components/AppText';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMockReports } from '../../../components/MockReportProvider';
import { ErrorState, InlineErrorNotice, ItemVisual, LoadingState, ReportTypeBadge, ScoreBadge, formatDate } from '../../../components/ui';
import { colors, radius } from '../../../components/theme';

export default function ReportDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { reports, myReportIds, matchesFor, markReturned, loading, loadError, refreshReports } = useMockReports();
  const [isCompleting, setIsCompleting] = useState(false);
  const [isConfirmVisible, setIsConfirmVisible] = useState(false);
  const [selectedPhotoUri, setSelectedPhotoUri] = useState<string | null>(null);
  const [completionError, setCompletionError] = useState('');
  useFocusEffect(useCallback(() => { void refreshReports(); }, [refreshReports]));
  const report = reports.find((item) => item.id === id);

  if (!report) {
    return (
      <SafeAreaView style={styles.missingScreen} edges={['top']}>
        {loading ? <LoadingState message="신고를 불러오는 중이에요" /> : (
          <ErrorState
            title={loadError ? '신고를 불러오지 못했어요' : '신고를 찾을 수 없어요'}
            description={loadError ?? '목록으로 돌아가 다시 확인해 주세요.'}
            onRetry={loadError ? () => { void refreshReports(); } : () => router.back()}
          />
        )}
      </SafeAreaView>
    );
  }

  const candidates = matchesFor(report.id);
  const completeReport = async () => {
    setIsConfirmVisible(false);
    setIsCompleting(true);
    setCompletionError('');
    try {
      await markReturned(report.id);
    } catch {
      setCompletionError('완료 상태를 저장하지 못했어요. 연결 상태를 확인하고 다시 시도해 주세요.');
    } finally {
      setIsCompleting(false);
    }
  };
  const confirmReturned = () => {
    if (isCompleting) return;
    setIsConfirmVisible(true);
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel="뒤로">
          <Text style={styles.backGlyph}>‹</Text>
        </Pressable>
        <Text style={styles.headerTitle}>신고 상세</Text>
        <Pressable onPress={() => router.push('/(tabs)/matches')} style={styles.headerAction} accessibilityLabel="매칭 후보 보기"><Text style={styles.headerActionText}>후보</Text></Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {loadError ? <InlineErrorNotice message={loadError} onRetry={() => { void refreshReports(); }} /> : null}
        {selectedPhotoUri && report.photoUris.includes(selectedPhotoUri) ? (
          <Image source={{ uri: selectedPhotoUri }} style={styles.mainPhoto} resizeMode="cover" />
        ) : <ItemVisual report={report} size="large" />}
        {report.photoUris.length > 1 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.photoGallery}>
            {report.photoUris.map((uri, index) => (
              <Pressable
                key={uri}
                accessibilityRole="button"
                accessibilityLabel={`신고 사진 ${index + 1} 보기`}
                accessibilityState={{ selected: (selectedPhotoUri ?? report.photoUris[0]) === uri }}
                onPress={() => setSelectedPhotoUri(uri)}
                style={[styles.photoGalleryThumb, (selectedPhotoUri ?? report.photoUris[0]) === uri && styles.photoGalleryThumbSelected]}
              >
                <Image source={{ uri }} style={styles.photoGalleryImage} resizeMode="cover" />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <View style={styles.badgeRow}>
          <ReportTypeBadge type={report.type} />
          <View style={[styles.statusBadge, report.status === 'returned' && styles.statusBadgeDone]}>
            <View style={[styles.statusDot, report.status === 'returned' && styles.statusDotDone]} />
            <Text style={[styles.statusText, report.status === 'returned' && styles.statusTextDone]}>{report.status === 'returned' ? '반환 완료' : '진행 중'}</Text>
          </View>
        </View>
        <Text style={styles.itemName}>{report.itemName}</Text>

        <View style={styles.infoGrid}>
          <InfoTile icon="◈" label="종류 · 색상" value={`${report.itemType} · ${report.color}`} />
          <InfoTile icon="◷" label="날짜" value={formatDate(report.date)} />
        </View>

        <View style={styles.locationCard}>
          <View style={styles.locationGlyphBox}><Text style={styles.locationGlyph}>⌖</Text></View>
          <View style={styles.locationCopy}><Text style={styles.locationCaption}>신고 장소</Text><Text style={styles.locationName}>{report.location}</Text></View>
        </View>

        {report.description ? (
          <View style={styles.descriptionCard}>
            <Text style={styles.blockTitle}>추가 설명</Text>
            <Text style={styles.descriptionText}>{report.description}</Text>
          </View>
        ) : null}

        <View style={styles.matchesHeading}>
          <View><Text style={styles.blockTitle}>매칭 후보</Text></View>
          {candidates.length > 0 ? <Text style={styles.candidateCount}>{candidates.length}건</Text> : null}
        </View>

        {report.status === 'returned' ? (
          <View style={styles.doneNote}><Text style={styles.doneCheck}>✓</Text><Text style={styles.doneText}>반환 완료된 신고예요. 열린 매칭 후보에서 제외됐어요.</Text></View>
        ) : candidates.length > 0 ? (
          <View style={styles.candidateList}>
            {candidates.map((match) => (
              <Pressable key={match.candidateReportId} onPress={() => router.push({ pathname: '/report/[id]', params: { id: match.candidate.id } })} style={styles.candidateCard}>
                <View style={styles.candidateMain}>
                  <View style={styles.candidateIcon}><Text style={styles.candidateEmoji}>✦</Text></View>
                  <View style={styles.candidateCopy}>
                    <Text style={styles.candidateName} numberOfLines={1}>{match.candidate.itemName}</Text>
                    <Text style={styles.candidateMeta} numberOfLines={1}>{match.candidate.color} · {match.candidate.location} · {formatDate(match.candidate.date)}</Text>
                  </View>
                  <ScoreBadge score={match.score} />
                </View>
                <View style={styles.reasonRow}>
                  {match.reasons.map((reason) => <Text key={reason} style={styles.reasonTag}>✓ {reason.replace(' 일치', '')}</Text>)}
                </View>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={styles.waitCard}>
            <View style={styles.waitIcon}><Text style={styles.waitGlyph}>⌕</Text></View>
            <View style={styles.waitCopy}><Text style={styles.waitTitle}>아직 매칭 후보가 없어요</Text></View>
          </View>
        )}

        <View style={{ height: 16 }} />
      </ScrollView>

      <Modal
        visible={isConfirmVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsConfirmVisible(false)}
      >
        <View style={styles.confirmOverlay}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="확인창 닫기"
            onPress={() => setIsConfirmVisible(false)}
            style={styles.confirmBackdrop}
          />
          <View style={styles.confirmCard}>
            <Text style={styles.confirmTitle}>반환 완료로 바꿀까요?</Text>
            <Text style={styles.confirmDescription}>완료 처리하면 열린 후보 목록에서 제외돼요.</Text>
            <View style={styles.confirmActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setIsConfirmVisible(false)}
                style={({ pressed }) => [styles.confirmCancelButton, pressed && styles.pressed]}
              >
                <Text style={styles.confirmCancelText}>취소</Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isCompleting}
                onPress={() => { void completeReport(); }}
                style={({ pressed }) => [styles.confirmActionButton, pressed && styles.pressed]}
              >
                <Text style={styles.confirmActionText}>완료 처리</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>

      {report.status === 'open' && myReportIds.includes(report.id) ? (
        <View style={styles.bottomBar}>
          {completionError ? <Text style={styles.completionError}>{completionError}</Text> : null}
          <Pressable onPress={confirmReturned} disabled={isCompleting} style={({ pressed }) => [styles.completeButton, isCompleting && styles.completing, pressed && styles.pressed]}>
            {isCompleting ? <><ActivityIndicator color="#FFFFFF" size="small" /><Text style={styles.completeText}>저장 중</Text></> : <><Text style={styles.completeIcon}>✓</Text><Text style={styles.completeText}>반환 완료 처리</Text></>}
          </Pressable>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function InfoTile({ icon, label, value }: { icon: string; label: string; value: string }) {
  return (
    <View style={styles.infoTile}>
      <View style={styles.infoIcon}><Text style={styles.infoGlyph}>{icon}</Text></View>
      <View><Text style={styles.infoLabel}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { paddingBottom: 16, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10 },
  backButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1, height: 40, justifyContent: 'center', width: 40 },
  backGlyph: { color: colors.ink, fontSize: 29, lineHeight: 31, marginTop: -2 },
  headerTitle: { color: colors.ink, fontSize: 16, fontWeight: '600' },
  headerAction: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 13, height: 40, justifyContent: 'center', minWidth: 44, paddingHorizontal: 9 },
  headerActionText: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  badgeRow: { alignItems: 'center', flexDirection: 'row', gap: 7, marginTop: 17 },
  statusBadge: { alignItems: 'center', backgroundColor: colors.paper, borderRadius: radius.pill, flexDirection: 'row', gap: 5, paddingHorizontal: 9, paddingVertical: 5 },
  statusBadgeDone: { backgroundColor: colors.limeSoft },
  statusDot: { backgroundColor: colors.gold, borderRadius: 4, height: 5, width: 5 },
  statusDotDone: { backgroundColor: colors.forest },
  statusText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  statusTextDone: { color: colors.forest },
  itemName: { color: colors.ink, fontSize: 28, fontWeight: '700', letterSpacing: -0.6, marginTop: 10 },
  mainPhoto: { backgroundColor: colors.paper, borderRadius: 22, height: 190, width: '100%' },
  photoGallery: { flexDirection: 'row', gap: 8, paddingTop: 9 },
  photoGalleryThumb: { borderColor: 'transparent', borderRadius: 12, borderWidth: 2, height: 66, overflow: 'hidden', width: 66 },
  photoGalleryThumbSelected: { borderColor: colors.forest },
  photoGalleryImage: { backgroundColor: colors.paper, height: '100%', width: '100%' },
  infoGrid: { flexDirection: 'row', gap: 10, marginTop: 19 },
  infoTile: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, flex: 1, gap: 10, minHeight: 76, paddingHorizontal: 11, paddingVertical: 13 },
  infoIcon: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 11, height: 32, justifyContent: 'center', width: 32 },
  infoGlyph: { color: colors.forest, fontSize: 18, fontWeight: '700' },
  infoLabel: { color: colors.muted, fontSize: 11 },
  infoValue: { color: colors.ink, fontSize: 13, fontWeight: '600', marginTop: 3 },
  locationCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 17, borderWidth: 1, flexDirection: 'row', marginTop: 10, padding: 15 },
  locationGlyphBox: { alignItems: 'center', backgroundColor: colors.blueSoft, borderRadius: 12, height: 37, justifyContent: 'center', width: 37 },
  locationGlyph: { color: colors.blue, fontSize: 23, fontWeight: '700' },
  locationCopy: { flex: 1, marginLeft: 10 },
  locationCaption: { color: colors.muted, fontSize: 11 },
  locationName: { color: colors.ink, fontSize: 14, fontWeight: '600', marginTop: 4 },
  descriptionCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 17, borderWidth: 1, marginTop: 10, padding: 14 },
  blockTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  descriptionText: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 8 },
  matchesHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12, marginTop: 24 },
  candidateCount: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  candidateList: { gap: 9 },
  candidateCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 17, borderWidth: 1, padding: 12 },
  candidateMain: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  candidateIcon: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 13, height: 40, justifyContent: 'center', width: 40 },
  candidateEmoji: { color: colors.forest, fontSize: 19 },
  candidateCopy: { flex: 1, minWidth: 0 },
  candidateName: { color: colors.ink, fontSize: 14, fontWeight: '600' },
  candidateMeta: { color: colors.muted, fontSize: 11, marginTop: 4 },
  reasonRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginTop: 10 },
  reasonTag: { backgroundColor: colors.limeSoft, borderRadius: 8, color: colors.forest, fontSize: 11, fontWeight: '700', overflow: 'hidden', paddingHorizontal: 7, paddingVertical: 5 },
  waitCard: { alignItems: 'center', backgroundColor: colors.paper, borderColor: colors.paperLine, borderRadius: 17, borderWidth: 1, flexDirection: 'row', padding: 15 },
  waitIcon: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 13, height: 42, justifyContent: 'center', width: 42 },
  waitGlyph: { color: colors.muted, fontSize: 24 },
  waitCopy: { marginLeft: 11 },
  waitTitle: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  doneNote: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 15, flexDirection: 'row', gap: 8, padding: 13 },
  doneCheck: { color: colors.forest, fontSize: 16, fontWeight: '700' },
  doneText: { color: colors.forest, flex: 1, fontSize: 11, fontWeight: '700', lineHeight: 15 },
  confirmOverlay: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: 24 },
  confirmBackdrop: { ...StyleSheet.absoluteFill, backgroundColor: '#1E2D2280' },
  confirmCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 20, borderWidth: 1, maxWidth: 360, padding: 20, width: '100%' },
  confirmTitle: { color: colors.ink, fontSize: 17, fontWeight: '700' },
  confirmDescription: { color: colors.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  confirmActions: { flexDirection: 'row', gap: 9, justifyContent: 'flex-end', marginTop: 20 },
  confirmCancelButton: { alignItems: 'center', backgroundColor: colors.paper, borderColor: colors.line, borderRadius: 12, borderWidth: 1, justifyContent: 'center', minHeight: 42, paddingHorizontal: 17 },
  confirmCancelText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  confirmActionButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 12, justifyContent: 'center', minHeight: 42, paddingHorizontal: 17 },
  confirmActionText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  bottomBar: { backgroundColor: colors.background, borderTopColor: colors.line, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 8 },
  completeButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 16, flexDirection: 'row', height: 50, justifyContent: 'center' },
  completing: { opacity: 0.7 },
  completionError: { color: colors.coral, fontSize: 11, marginBottom: 8, textAlign: 'center' },
  completeIcon: { color: colors.lime, fontSize: 16, fontWeight: '700', marginRight: 8 },
  completeText: { color: '#FFFFFF', fontSize: 13, fontWeight: '700' },
  pressed: { opacity: 0.86 },
  missingScreen: { alignItems: 'center', backgroundColor: colors.background, flex: 1, justifyContent: 'center', padding: 20 },
  missingTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', marginTop: 20 },
  missingBody: { color: colors.muted, fontSize: 12, marginTop: 7 },
});
