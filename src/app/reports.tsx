import { useCallback, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text, appFontFamily } from '../../components/AppText';
import { EntranceView, ReportCard, SectionHeading } from '../../components/ui';
import { useMockReports } from '../../components/MockReportProvider';
import { colors, radius } from '../../components/theme';
import type { ReportType } from '../../components/reportTypes';

type Filter = 'all' | ReportType;
const filters: { key: Filter; label: string }[] = [
  { key: 'all', label: '전체' },
  { key: 'lost', label: '분실' },
  { key: 'found', label: '습득' },
];

export default function ReportsScreen() {
  const { reports, matches, loading, loadError, refreshReports } = useMockReports();
  useFocusEffect(useCallback(() => { void refreshReports(); }, [refreshReports]));
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const orderedReports = useMemo(
    () => [...reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reports],
  );
  const visibleReports = orderedReports.filter((report) => {
    const matchesType = filter === 'all' || report.type === filter;
    const value = `${report.itemName} ${report.itemType} ${report.color} ${report.location}`.toLowerCase();
    return matchesType && value.includes(query.trim().toLowerCase());
  });

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]} accessibilityLabel="홈으로 돌아가기">
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>고양창의캠퍼스</Text>
            <Text style={styles.title}>신고 목록</Text>
          </View>
          <Text style={styles.totalCount}>{reports.length}건</Text>
        </View>

        <View style={styles.searchBox}>
          <Text style={styles.searchIcon}>⌕</Text>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="물건명, 색상, 장소 검색"
            placeholderTextColor={colors.faint}
            style={styles.searchInput}
            returnKeyType="search"
          />
          {query.length > 0 ? <Pressable onPress={() => setQuery('')}><Text style={styles.clearSearch}>×</Text></Pressable> : null}
        </View>

        <View style={styles.filterHeader}>
          <SectionHeading title="신고 둘러보기" />
          <Text style={styles.resultCount}>{visibleReports.length}건</Text>
        </View>
        <View style={styles.filterRow}>
          {filters.map((item) => {
            const selected = filter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setFilter(item.key)}
                style={({ pressed }) => [styles.filterChip, selected && styles.filterChipSelected, pressed && styles.chipPressed]}
              >
                <Text style={[styles.filterText, selected && styles.filterTextSelected]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.reportList}>
          {visibleReports.map((report, index) => {
            const reportMatches = matches.filter((match) => match.reportId === report.id);
            return (
              <ReportCard
                key={report.id}
                report={report}
                onPress={() => router.push({ pathname: '/report/[id]', params: { id: report.id } })}
                matchCount={reportMatches.length}
                bestScore={reportMatches[0]?.score}
                motionKey={filter}
                enterDelay={Math.min(index * 45, 180)}
              />
            );
          })}
          {visibleReports.length === 0 ? (
            <EntranceView motionKey={`${filter}-${query}`}>
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}><Text style={styles.emptyGlyph}>⌕</Text></View>
                <Text style={styles.emptyTitle}>{loading ? '신고를 불러오는 중이에요' : loadError ? '신고를 불러오지 못했어요' : '신고를 찾지 못했어요'}</Text>
                <Text style={styles.emptyBody}>{loadError ?? (loading ? '잠시만 기다려 주세요.' : '검색어를 바꾸거나 다른 분류를 선택해 보세요.')}</Text>
              </View>
            </EntranceView>
          ) : null}
        </View>

        {loadError ? <Pressable onPress={() => { void refreshReports(); }} style={styles.demoNotice}><Text style={styles.demoText}>다시 불러오기 ↻</Text></Pressable> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { paddingBottom: 28, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', paddingBottom: 20, paddingTop: 8 },
  backButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, height: 42, justifyContent: 'center', width: 42 },
  backGlyph: { color: colors.ink, fontSize: 29, lineHeight: 32, marginTop: -2 },
  headerCopy: { flex: 1, marginLeft: 12 },
  eyebrow: { color: colors.forest, fontSize: 11, fontWeight: '600' },
  title: { color: colors.ink, fontSize: 25, fontWeight: '700', letterSpacing: -0.5, marginTop: 3 },
  totalCount: { color: colors.forest, fontSize: 12, fontWeight: '600' },
  searchBox: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1, flexDirection: 'row', height: 52, paddingHorizontal: 14 },
  searchIcon: { color: colors.muted, fontSize: 24, marginRight: 8 },
  searchInput: { color: colors.ink, flex: 1, fontFamily: appFontFamily, fontSize: 14, height: '100%' },
  clearSearch: { color: colors.muted, fontSize: 23, paddingHorizontal: 4 },
  filterHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  resultCount: { color: colors.faint, fontSize: 12, marginTop: 16 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 13 },
  filterChip: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 15, paddingVertical: 9 },
  filterChipSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  filterText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  filterTextSelected: { color: '#FFFFFF' },
  chipPressed: { transform: [{ scale: 0.96 }] },
  reportList: { gap: 10 },
  emptyState: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 34 },
  emptyIcon: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 16, height: 48, justifyContent: 'center', width: 48 },
  emptyGlyph: { color: colors.forest, fontSize: 27 },
  emptyTitle: { color: colors.ink, fontSize: 15, fontWeight: '600', marginTop: 12 },
  emptyBody: { color: colors.muted, fontSize: 12, marginTop: 5, textAlign: 'center' },
  demoNotice: { alignItems: 'center', backgroundColor: colors.paper, borderRadius: 12, flexDirection: 'row', gap: 8, marginTop: 17, paddingHorizontal: 12, paddingVertical: 11 },
  demoIcon: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  demoText: { color: colors.muted, flex: 1, fontSize: 11, lineHeight: 16 },
  pressed: { opacity: 0.8, transform: [{ scale: 0.97 }] },
});
