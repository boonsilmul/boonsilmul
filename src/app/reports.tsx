import { useCallback, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppText as Text, appFontFamily } from '../../components/AppText';
import { EntranceView, ReportCard, SectionHeading } from '../../components/ui';
import { useMockReports } from '../../components/MockReportProvider';
import { colors, radius } from '../../components/theme';
import type { ReportType } from '../../components/reportTypes';

type Category = 'all' | 'electronics' | 'wallet' | 'umbrella' | 'bag' | 'other';
type DateRange = 'all' | 'today' | 'week';
type Building = 'all' | '인농관' | '세종관';
type ReportFilters = {
  type: 'all' | ReportType;
  category: Category;
  dateRange: DateRange;
  building: Building;
  floor: string;
  place: string;
};

const initialFilters: ReportFilters = {
  type: 'all',
  category: 'all',
  dateRange: 'all',
  building: 'all',
  floor: 'all',
  place: 'all',
};

const categories: { key: Category; label: string; icon: string; itemTypes: string[] }[] = [
  { key: 'all', label: '전체', icon: '⌕', itemTypes: [] },
  { key: 'electronics', label: '전자기기', icon: '▣', itemTypes: ['전자기기', '이어폰', '휴대폰'] },
  { key: 'wallet', label: '지갑·카드', icon: '▤', itemTypes: ['지갑', '카드'] },
  { key: 'umbrella', label: '우산', icon: '☂', itemTypes: ['우산'] },
  { key: 'bag', label: '가방', icon: '▱', itemTypes: ['가방'] },
  { key: 'other', label: '기타', icon: '✳', itemTypes: ['기타'] },
];

const dateRanges: { key: DateRange; label: string; caption: string }[] = [
  { key: 'all', label: '전체', caption: '전체 기간' },
  { key: 'today', label: '오늘', caption: '오늘 등록' },
  { key: 'week', label: '7일', caption: '최근 7일' },
];

const floors = ['건물 밖', '1층', '2층', '3층', '4층', '5층', '6층', '7층', '층 모름'];
const places = ['카페테리아', '도서관', '학식식당', '편의점', '흡연장', '강의실', '복도', '화장실', '계단/엘리베이터', '기타'];
const knownPlaceKeywords = ['카페테리아', '도서관', '학식식당', '편의점', '흡연장', '강의실', '복도', '화장실', '계단', '엘리베이터'];

function getLocationParts(location: string) {
  const [building = '', floor = '', ...detail] = location.split('·').map((part) => part.trim());
  return { building, floor, detail: detail.join(' ').toLocaleLowerCase() };
}

function matchesPlace(detail: string, place: string): boolean {
  if (place === 'all') return true;

  if (place === '기타') {
    return !knownPlaceKeywords.some((keyword) => detail.includes(keyword.toLocaleLowerCase()));
  }
  if (place === '계단/엘리베이터') {
    return detail.includes('계단') || detail.includes('엘리베이터');
  }
  return detail.includes(place.toLocaleLowerCase());
}

function isWithinDateRange(createdAt: string, range: DateRange) {
  if (range === 'all') return true;

  const registrationDate = new Date(createdAt);
  if (Number.isNaN(registrationDate.getTime())) return false;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);
  if (range === 'today') return registrationDate >= today && registrationDate < tomorrow;

  const firstDay = new Date(today);
  firstDay.setDate(today.getDate() - 6);
  return registrationDate >= firstDay && registrationDate < tomorrow;
}

export default function ReportsScreen() {
  const { reports, matches, loading, loadError, refreshReports } = useMockReports();
  useFocusEffect(useCallback(() => { void refreshReports(); }, [refreshReports]));
  const [filters, setFilters] = useState<ReportFilters>(initialFilters);
  const [draftFilters, setDraftFilters] = useState<ReportFilters>(initialFilters);
  const [query, setQuery] = useState('');
  const [isFilterVisible, setIsFilterVisible] = useState(false);

  const orderedReports = useMemo(
    () => [...reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [reports],
  );
  const visibleReports = orderedReports.filter((report) => {
    const category = categories.find((item) => item.key === filters.category);
    const location = getLocationParts(report.location);
    const matchesType = filters.type === 'all' || report.type === filters.type;
    const matchesCategory = !category || category.itemTypes.length === 0 || category.itemTypes.includes(report.itemType);
    const matchesBuilding = filters.building === 'all' || location.building === filters.building;
    const matchesFloor = filters.floor === 'all' || location.floor === filters.floor;
    const matchesReportPlace = matchesPlace(location.detail, filters.place);
    const matchesDate = isWithinDateRange(report.createdAt, filters.dateRange);
    const value = `${report.itemName} ${report.itemType} ${report.color} ${report.location}`.toLowerCase();
    return matchesType && matchesCategory && matchesBuilding && matchesFloor && matchesReportPlace && matchesDate && value.includes(query.trim().toLowerCase());
  });

  const activeFilterCount = [
    filters.type !== 'all',
    filters.category !== 'all',
    filters.dateRange !== 'all',
    filters.building !== 'all',
    filters.floor !== 'all',
    filters.place !== 'all',
  ].filter(Boolean).length;

  const openFilters = () => {
    setDraftFilters(filters);
    setIsFilterVisible(true);
  };

  const applyFilters = () => {
    setFilters(draftFilters);
    setIsFilterVisible(false);
  };

  const resetFilters = () => {
    setFilters(initialFilters);
    setDraftFilters(initialFilters);
    setQuery('');
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={({ pressed }) => [styles.backButton, pressed && styles.pressed]} accessibilityLabel="홈으로 돌아가기">
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>
          <View style={styles.headerCopy}>
            <Text style={styles.eyebrow}>중부대학교 고양캠퍼스</Text>
            <Text style={styles.title}>분실물 둘러보기</Text>
          </View>
          <View style={styles.headerCount}>
            <Text style={styles.headerCountValue}>{reports.length}</Text>
            <Text style={styles.headerCountLabel}>신고</Text>
          </View>
        </View>

        <View style={styles.introCard}>
          <View style={styles.introMark}><Text style={styles.introGlyph}>✦</Text></View>
          <View style={styles.introCopy}>
            <Text style={styles.introTitle}>캠퍼스에서 찾고 있어요</Text>
            <Text style={styles.introBody}>인농관과 세종관의 분실·습득 신고를 모았어요.</Text>
          </View>
          <Text style={styles.introArrow}>⌕</Text>
        </View>

        <View style={styles.searchRow}>
          <View style={styles.searchBox}>
            <Text style={styles.searchIcon}>⌕</Text>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="물건, 색상, 장소 검색"
              placeholderTextColor={colors.faint}
              style={styles.searchInput}
              returnKeyType="search"
            />
            {query.length > 0 ? <Pressable onPress={() => setQuery('')} accessibilityLabel="검색어 지우기"><Text style={styles.clearSearch}>×</Text></Pressable> : null}
          </View>
          <Pressable onPress={openFilters} style={({ pressed }) => [styles.filterButton, pressed && styles.pressed]} accessibilityRole="button" accessibilityLabel={`상세 필터 ${activeFilterCount > 0 ? `${activeFilterCount}개 적용됨` : ''}`}>
            <Text style={styles.filterGlyph}>≡</Text>
            <Text style={styles.filterButtonLabel}>필터</Text>
            {activeFilterCount > 0 ? <View style={styles.filterCount}><Text style={styles.filterCountText}>{activeFilterCount}</Text></View> : null}
          </Pressable>
        </View>

        <View style={styles.typeSegment}>
          {([
            { key: 'all', label: '전체' },
            { key: 'lost', label: '분실' },
            { key: 'found', label: '습득' },
          ] as const).map((item) => {
            const selected = filters.type === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setFilters((current) => ({ ...current, type: item.key }))}
                style={({ pressed }) => [styles.typeSegmentItem, selected && styles.typeSegmentSelected, pressed && styles.chipPressed]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <Text style={[styles.typeSegmentText, selected && styles.typeSegmentTextSelected]}>{item.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.categoryHeading}>
          <Text style={styles.categoryTitle}>무엇을 찾으세요?</Text>
          {activeFilterCount > 0 ? <Pressable onPress={resetFilters}><Text style={styles.resetLink}>조건 초기화</Text></Pressable> : null}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
          {categories.map((category) => {
            const selected = filters.category === category.key;
            return (
              <Pressable
                key={category.key}
                onPress={() => setFilters((current) => ({ ...current, category: category.key }))}
                style={({ pressed }) => [styles.categoryButton, pressed && styles.categoryPressed]}
                accessibilityRole="button"
                accessibilityState={{ selected }}
              >
                <View style={[styles.categoryIconWrap, selected && styles.categoryIconWrapSelected]}>
                  <Text style={[styles.categoryIcon, selected && styles.categoryIconSelected]}>{category.icon}</Text>
                </View>
                <Text style={[styles.categoryLabel, selected && styles.categoryLabelSelected]}>{category.label}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {activeFilterCount > 0 ? (
          <View style={styles.activeSummary}>
            <View style={styles.activeDot} />
            <Text style={styles.activeSummaryText}>필터 적용 중</Text>
            <Text style={styles.activeSummaryCount}>{visibleReports.length}건</Text>
          </View>
        ) : null}

        <View style={styles.feedHeading}>
          <SectionHeading title="캠퍼스 신고" />
          <View style={styles.feedCount}><Text style={styles.feedCountText}>{visibleReports.length}건</Text></View>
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
                motionKey={`${filters.type}-${filters.category}-${filters.dateRange}-${filters.building}-${filters.floor}-${filters.place}-${query}`}
                enterDelay={Math.min(index * 45, 180)}
              />
            );
          })}
          {visibleReports.length === 0 ? (
            <EntranceView motionKey={`${filters.type}-${filters.category}-${query}`}>
              <View style={styles.emptyState}>
                <View style={styles.emptyIcon}><Text style={styles.emptyGlyph}>⌕</Text></View>
                <Text style={styles.emptyTitle}>{loading ? '신고를 불러오는 중이에요' : loadError ? '신고를 불러오지 못했어요' : '조건에 맞는 신고가 없어요'}</Text>
                <Text style={styles.emptyBody}>{loadError ?? (loading ? '잠시만 기다려 주세요.' : '검색어를 바꾸거나 필터 조건을 줄여보세요.')}</Text>
                {loadError ? (
                  <Pressable onPress={() => { void refreshReports(); }} style={({ pressed }) => [styles.emptyAction, pressed && styles.pressed]}>
                    <Text style={styles.emptyActionText}>다시 불러오기</Text>
                  </Pressable>
                ) : !loading && visibleReports.length === 0 ? (
                  <Pressable onPress={resetFilters} style={({ pressed }) => [styles.emptyAction, pressed && styles.pressed]}>
                    <Text style={styles.emptyActionText}>전체 신고 보기</Text>
                  </Pressable>
                ) : null}
              </View>
            </EntranceView>
          ) : null}
        </View>

        {loadError ? <Pressable onPress={() => { void refreshReports(); }} style={styles.demoNotice}><Text style={styles.demoText}>목록을 다시 불러오기 ↻</Text></Pressable> : null}
      </ScrollView>

      <ReportFilterSheet
        visible={isFilterVisible}
        value={draftFilters}
        onChange={setDraftFilters}
        onClose={() => setIsFilterVisible(false)}
        onReset={resetFilters}
        onApply={applyFilters}
      />
    </SafeAreaView>
  );
}

function ReportFilterSheet({
  visible,
  value,
  onChange,
  onClose,
  onReset,
  onApply,
}: {
  visible: boolean;
  value: ReportFilters;
  onChange: (next: ReportFilters) => void;
  onClose: () => void;
  onReset: () => void;
  onApply: () => void;
}) {
  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose} statusBarTranslucent>
      <View style={styles.modalRoot}>
        <Pressable style={styles.modalScrim} onPress={onClose} accessibilityLabel="필터 닫기" />
        <SafeAreaView style={styles.sheetSafeArea} edges={['bottom']}>
          <View style={styles.sheet}>
            <View style={styles.sheetHandle} />
            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetEyebrow}>CAMPUS FILTER</Text>
                <Text style={styles.sheetTitle}>필터</Text>
              </View>
              <Pressable onPress={onClose} style={({ pressed }) => [styles.sheetClose, pressed && styles.pressed]} accessibilityLabel="닫기">
                <Text style={styles.sheetCloseText}>×</Text>
              </Pressable>
            </View>

            <ScrollView style={styles.sheetScroll} contentContainerStyle={styles.sheetContent} showsVerticalScrollIndicator={false}>
              <View style={styles.sheetSection}>
                <View style={styles.sheetSectionHeading}>
                  <Text style={styles.sheetSectionTitle}>신고 종류</Text>
                  <Text style={styles.sheetSectionHint}>찾는 흐름에 맞춰 골라보세요</Text>
                </View>
                <View style={styles.sheetTypeRow}>
                  {([
                    { key: 'all', label: '전체' },
                    { key: 'lost', label: '분실물' },
                    { key: 'found', label: '습득물' },
                  ] as const).map((item) => {
                    const selected = value.type === item.key;
                    return (
                      <Pressable
                        key={item.key}
                        onPress={() => onChange({ ...value, type: item.key })}
                        style={({ pressed }) => [styles.sheetTypeChip, selected && styles.sheetTypeChipSelected, pressed && styles.chipPressed]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text style={[styles.sheetTypeText, selected && styles.sheetTypeTextSelected]}>{item.label}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.sheetSection}>
                <View style={styles.sheetSectionHeading}>
                  <Text style={styles.sheetSectionTitle}>언제 등록됐나요?</Text>
                  <Text style={styles.sheetSectionHint}>날짜 범위를 선택해요</Text>
                </View>
                <View style={styles.dateOptionRow}>
                  {dateRanges.map((option) => {
                    const selected = value.dateRange === option.key;
                    return (
                      <Pressable
                        key={option.key}
                        onPress={() => onChange({ ...value, dateRange: option.key })}
                        style={({ pressed }) => [styles.dateOption, selected && styles.dateOptionSelected, pressed && styles.chipPressed]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text style={[styles.dateOptionLabel, selected && styles.dateOptionLabelSelected]}>{option.label}</Text>
                        <Text style={[styles.dateOptionCaption, selected && styles.dateOptionCaptionSelected]}>{option.caption}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              <View style={styles.sheetSection}>
                <View style={styles.sheetSectionHeading}>
                  <Text style={styles.sheetSectionTitle}>어디에서 찾을까요?</Text>
                  <Text style={styles.sheetSectionHint}>고양캠퍼스 건물과 장소</Text>
                </View>
                <View style={styles.buildingRow}>
                  {(['all', '인농관', '세종관'] as const).map((building) => {
                    const selected = value.building === building;
                    return (
                      <Pressable
                        key={building}
                        onPress={() => onChange({ ...value, building, floor: 'all', place: 'all' })}
                        style={({ pressed }) => [styles.buildingOption, selected && styles.buildingOptionSelected, pressed && styles.chipPressed]}
                        accessibilityRole="button"
                        accessibilityState={{ selected }}
                      >
                        <Text style={[styles.buildingOptionText, selected && styles.buildingOptionTextSelected]}>{building === 'all' ? '전체 캠퍼스' : building}</Text>
                      </Pressable>
                    );
                  })}
                </View>

                {value.building !== 'all' ? (
                  <>
                    <Text style={styles.subsectionLabel}>층</Text>
                    <View style={styles.choiceWrap}>
                      {['all', ...floors].map((floor) => {
                        const selected = value.floor === floor;
                        return (
                          <SelectChip
                            key={floor}
                            label={floor === 'all' ? '모든 층' : floor}
                            selected={selected}
                            onPress={() => onChange({ ...value, floor })}
                          />
                        );
                      })}
                    </View>
                  </>
                ) : (
                  <View style={styles.locationHintCard}>
                    <View style={styles.locationHintIcon}><Text style={styles.locationHintGlyph}>⌖</Text></View>
                    <Text style={styles.locationHintText}>건물을 선택하면 층별 신고도 골라볼 수 있어요.</Text>
                    <Text style={styles.locationHintArrow}>›</Text>
                  </View>
                )}

                <Text style={styles.subsectionLabel}>시설·장소</Text>
                <View style={styles.choiceWrap}>
                  {['all', ...places].map((place) => {
                    const selected = value.place === place;
                    return (
                      <SelectChip
                        key={place}
                        label={place === 'all' ? '모든 장소' : place}
                        selected={selected}
                        onPress={() => onChange({ ...value, place })}
                      />
                    );
                  })}
                </View>
              </View>
              <View style={{ height: 12 }} />
            </ScrollView>

            <View style={styles.sheetFooter}>
              <Pressable onPress={onReset} style={({ pressed }) => [styles.clearButton, pressed && styles.pressed]}>
                <Text style={styles.clearButtonText}>초기화</Text>
              </Pressable>
              <Pressable onPress={onApply} style={({ pressed }) => [styles.applyButton, pressed && styles.pressed]}>
                <Text style={styles.applyButtonText}>조건 적용</Text>
                <Text style={styles.applyButtonArrow}>↗</Text>
              </Pressable>
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

function SelectChip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.selectChip, selected && styles.selectChipSelected, pressed && styles.chipPressed]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <Text style={[styles.selectChipText, selected && styles.selectChipTextSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { paddingBottom: 28, paddingHorizontal: 20 },
  header: { alignItems: 'center', flexDirection: 'row', paddingBottom: 15, paddingTop: 8 },
  backButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1, height: 42, justifyContent: 'center', width: 42 },
  backGlyph: { color: colors.ink, fontSize: 29, lineHeight: 32, marginTop: -2 },
  headerCopy: { flex: 1, marginLeft: 12 },
  eyebrow: { color: colors.forest, fontSize: 10, fontWeight: '700', letterSpacing: 0.2 },
  title: { color: colors.ink, fontSize: 24, fontWeight: '800', letterSpacing: -0.6, marginTop: 3 },
  headerCount: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 13, flexDirection: 'row', gap: 4, paddingHorizontal: 11, paddingVertical: 8 },
  headerCountValue: { color: colors.forest, fontSize: 13, fontWeight: '800' },
  headerCountLabel: { color: colors.forest, fontSize: 10, fontWeight: '600' },
  introCard: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 19, flexDirection: 'row', marginBottom: 14, minHeight: 72, paddingHorizontal: 14, paddingVertical: 12 },
  introMark: { alignItems: 'center', backgroundColor: '#FFFFFF20', borderRadius: 13, height: 40, justifyContent: 'center', width: 40 },
  introGlyph: { color: colors.lime, fontSize: 19, fontWeight: '700' },
  introCopy: { flex: 1, marginLeft: 11 },
  introTitle: { color: '#FFF9EF', fontSize: 13, fontWeight: '700' },
  introBody: { color: '#D9E8D7', fontSize: 10, lineHeight: 15, marginTop: 4 },
  introArrow: { color: '#FFFFFFB8', fontSize: 24, marginLeft: 7 },
  searchRow: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  searchBox: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 15, borderWidth: 1, flex: 1, flexDirection: 'row', height: 49, paddingHorizontal: 13 },
  searchIcon: { color: colors.forest, fontSize: 21, marginRight: 8 },
  searchInput: { color: colors.ink, flex: 1, fontFamily: appFontFamily, fontSize: 13, height: '100%' },
  clearSearch: { color: colors.muted, fontSize: 22, paddingHorizontal: 4 },
  filterButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 15, borderWidth: 1, height: 49, justifyContent: 'center', minWidth: 64, paddingHorizontal: 9, position: 'relative' },
  filterGlyph: { color: colors.forest, fontSize: 20, fontWeight: '600', lineHeight: 20 },
  filterButtonLabel: { color: colors.ink, fontSize: 9, fontWeight: '700', marginTop: 1 },
  filterCount: { alignItems: 'center', backgroundColor: colors.coral, borderColor: colors.surface, borderRadius: radius.pill, borderWidth: 1, height: 17, justifyContent: 'center', minWidth: 17, paddingHorizontal: 4, position: 'absolute', right: -5, top: -5 },
  filterCountText: { color: '#FFFFFF', fontSize: 9, fontWeight: '800' },
  typeSegment: { backgroundColor: colors.paper, borderRadius: 13, flexDirection: 'row', gap: 4, marginTop: 14, padding: 4 },
  typeSegmentItem: { alignItems: 'center', borderRadius: 10, flex: 1, height: 36, justifyContent: 'center' },
  typeSegmentSelected: { backgroundColor: colors.surface, shadowColor: colors.shadow, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 4, elevation: 1 },
  typeSegmentText: { color: colors.muted, fontSize: 12, fontWeight: '600' },
  typeSegmentTextSelected: { color: colors.forest, fontWeight: '800' },
  categoryHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 23 },
  categoryTitle: { color: colors.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 },
  resetLink: { color: colors.forest, fontSize: 10, fontWeight: '700' },
  categoryRow: { gap: 17, paddingBottom: 2, paddingHorizontal: 1, paddingTop: 11 },
  categoryButton: { alignItems: 'center', minWidth: 57 },
  categoryPressed: { opacity: 0.8, transform: [{ scale: 0.95 }] },
  categoryIconWrap: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: radius.pill, borderWidth: 1, height: 47, justifyContent: 'center', width: 47 },
  categoryIconWrapSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  categoryIcon: { color: colors.forest, fontSize: 19, fontWeight: '700' },
  categoryIconSelected: { color: '#FFFFFF' },
  categoryLabel: { color: colors.muted, fontSize: 9, fontWeight: '600', marginTop: 6 },
  categoryLabelSelected: { color: colors.forest, fontWeight: '800' },
  activeSummary: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 10, flexDirection: 'row', gap: 7, marginTop: 14, paddingHorizontal: 11, paddingVertical: 8 },
  activeDot: { backgroundColor: colors.forest, borderRadius: radius.pill, height: 6, width: 6 },
  activeSummaryText: { color: colors.forest, flex: 1, fontSize: 10, fontWeight: '700' },
  activeSummaryCount: { color: colors.forest, fontSize: 10, fontWeight: '800' },
  feedHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 3 },
  feedCount: { backgroundColor: colors.paper, borderRadius: radius.pill, marginTop: 16, paddingHorizontal: 9, paddingVertical: 5 },
  feedCountText: { color: colors.muted, fontSize: 10, fontWeight: '700' },
  reportList: { gap: 10 },
  emptyState: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 19, borderWidth: 1, paddingHorizontal: 20, paddingVertical: 28 },
  emptyIcon: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 15, height: 45, justifyContent: 'center', width: 45 },
  emptyGlyph: { color: colors.forest, fontSize: 24 },
  emptyTitle: { color: colors.ink, fontSize: 14, fontWeight: '700', marginTop: 11 },
  emptyBody: { color: colors.muted, fontSize: 11, marginTop: 5, textAlign: 'center' },
  emptyAction: { backgroundColor: colors.forest, borderRadius: 11, marginTop: 13, paddingHorizontal: 13, paddingVertical: 9 },
  emptyActionText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  demoNotice: { alignItems: 'center', backgroundColor: colors.paper, borderRadius: 12, flexDirection: 'row', gap: 8, marginTop: 16, paddingHorizontal: 12, paddingVertical: 10 },
  demoIcon: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  demoText: { color: colors.muted, flex: 1, fontSize: 10, lineHeight: 15 },
  pressed: { opacity: 0.82 },
  chipPressed: { transform: [{ scale: 0.97 }] },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  modalScrim: { ...StyleSheet.absoluteFill, backgroundColor: '#1E2D2280' },
  sheetSafeArea: { maxHeight: '94%' },
  sheet: { backgroundColor: colors.background, borderTopLeftRadius: 25, borderTopRightRadius: 25, maxHeight: '100%', overflow: 'hidden', paddingTop: 8 },
  sheetHandle: { alignSelf: 'center', backgroundColor: colors.line, borderRadius: radius.pill, height: 4, marginBottom: 13, width: 38 },
  sheetHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 14 },
  sheetEyebrow: { color: colors.forest, fontSize: 9, fontWeight: '800', letterSpacing: 1 },
  sheetTitle: { color: colors.ink, fontSize: 22, fontWeight: '800', letterSpacing: -0.5, marginTop: 3 },
  sheetClose: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, height: 36, justifyContent: 'center', width: 36 },
  sheetCloseText: { color: colors.ink, fontSize: 23, lineHeight: 25, marginTop: -2 },
  sheetScroll: { flexShrink: 1 },
  sheetContent: { paddingBottom: 15, paddingHorizontal: 20 },
  sheetSection: { borderTopColor: colors.line, borderTopWidth: 1, paddingBottom: 17, paddingTop: 17 },
  sheetSectionHeading: { marginBottom: 11 },
  sheetSectionTitle: { color: colors.ink, fontSize: 14, fontWeight: '800' },
  sheetSectionHint: { color: colors.muted, fontSize: 10, marginTop: 4 },
  sheetTypeRow: { backgroundColor: colors.paper, borderRadius: 12, flexDirection: 'row', gap: 4, padding: 4 },
  sheetTypeChip: { alignItems: 'center', borderRadius: 9, flex: 1, height: 36, justifyContent: 'center' },
  sheetTypeChipSelected: { backgroundColor: colors.forest },
  sheetTypeText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  sheetTypeTextSelected: { color: '#FFFFFF', fontWeight: '800' },
  dateOptionRow: { flexDirection: 'row', gap: 8 },
  dateOption: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, flex: 1, justifyContent: 'center', minHeight: 58 },
  dateOptionSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  dateOptionLabel: { color: colors.ink, fontSize: 12, fontWeight: '800' },
  dateOptionLabelSelected: { color: '#FFFFFF' },
  dateOptionCaption: { color: colors.faint, fontSize: 9, marginTop: 3 },
  dateOptionCaptionSelected: { color: '#D9E8D7' },
  buildingRow: { flexDirection: 'row', gap: 7 },
  buildingOption: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 11, borderWidth: 1, flex: 1, justifyContent: 'center', minHeight: 40, paddingHorizontal: 8 },
  buildingOptionSelected: { backgroundColor: colors.limeSoft, borderColor: colors.forest },
  buildingOptionText: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  buildingOptionTextSelected: { color: colors.forest, fontWeight: '800' },
  subsectionLabel: { color: colors.muted, fontSize: 10, fontWeight: '700', marginBottom: 8, marginTop: 14 },
  choiceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  selectChip: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: radius.pill, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 8 },
  selectChipSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  selectChipText: { color: colors.muted, fontSize: 10, fontWeight: '600' },
  selectChipTextSelected: { color: '#FFFFFF', fontWeight: '700' },
  locationHintCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, flexDirection: 'row', gap: 9, marginTop: 10, paddingHorizontal: 11, paddingVertical: 10 },
  locationHintIcon: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 9, height: 31, justifyContent: 'center', width: 31 },
  locationHintGlyph: { color: colors.forest, fontSize: 18, fontWeight: '700' },
  locationHintText: { color: colors.muted, flex: 1, fontSize: 10, lineHeight: 15 },
  locationHintArrow: { color: colors.faint, fontSize: 19 },
  sheetFooter: { alignItems: 'center', backgroundColor: colors.background, borderTopColor: colors.line, borderTopWidth: 1, flexDirection: 'row', gap: 9, paddingHorizontal: 20, paddingTop: 11, paddingBottom: 12 },
  clearButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, height: 48, justifyContent: 'center', minWidth: 85 },
  clearButtonText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  applyButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 13, flex: 1, flexDirection: 'row', height: 48, justifyContent: 'center' },
  applyButtonText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  applyButtonArrow: { color: colors.lime, fontSize: 14, fontWeight: '700', marginLeft: 7 },
});
