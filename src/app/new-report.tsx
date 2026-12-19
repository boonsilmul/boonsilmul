import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { AppText as Text, appFontFamily } from '../../components/AppText';
import { router, useLocalSearchParams } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useMockReports } from '../../components/MockReportProvider';
import { colors } from '../../components/theme';
import type { ReportType } from '../../components/reportTypes';

const itemTypes = ['전자기기', '이어폰', '지갑', '카드', '우산', '가방', '기타'];
const buildings = ['인농관', '세종관'];
const floors = ['건물 밖', '1층', '2층', '3층', '4층', '5층', '6층', '7층', '층 모름'];
const weekdays = ['일', '월', '화', '수', '목', '금', '토'];
const MAX_PHOTOS = 5;

function today() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
}

export default function NewReportScreen() {
  const params = useLocalSearchParams<{ type?: string }>();
  const initialType: ReportType = params.type === 'found' ? 'found' : 'lost';
  const { addReport } = useMockReports();
  const [type, setType] = useState<ReportType>(initialType);
  const [itemType, setItemType] = useState('');
  const [itemName, setItemName] = useState('');
  const [color, setColor] = useState('');
  const [building, setBuilding] = useState('');
  const [floor, setFloor] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [date, setDate] = useState<string | null>(today());
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const currentDate = new Date();
    return new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  });
  const [isCalendarVisible, setIsCalendarVisible] = useState(false);
  const [description, setDescription] = useState('');
  const [photoUris, setPhotoUris] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const choosePhoto = async () => {
    const remaining = MAX_PHOTOS - photoUris.length;
    if (isPickingPhoto || isSubmitting || remaining <= 0) return;
    setPhotoError('');
    setIsPickingPhoto(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: remaining,
        orderedSelection: true,
        quality: 0.75,
      });
      if (!result.canceled) {
        const selectedUris = result.assets.map((asset) => asset.uri);
        setPhotoUris((current) => [...new Set([...current, ...selectedUris])].slice(0, MAX_PHOTOS));
      }
    } catch {
      setPhotoError('사진을 불러오지 못했어요. 권한을 확인하고 다시 시도해 주세요.');
    } finally {
      setIsPickingPhoto(false);
    }
  };

  const submit = async () => {
    if (isSubmitting || isPickingPhoto) return;
    const finalLocation = [building, floor, locationDetail.trim()].filter(Boolean).join(' · ');
    if (!itemType || !itemName.trim() || !color.trim() || !building || !floor || !locationDetail.trim() || (date && !/^\d{4}-\d{2}-\d{2}$/.test(date))) {
      setError('필수 항목을 확인해 주세요.');
      return;
    }
    setError('');
    Keyboard.dismiss();
    setIsSubmitting(true);
    try {
      await addReport({
        type,
        itemType,
        itemName: itemName.trim(),
        color: color.trim(),
        location: finalLocation,
        date,
        photoUris,
        description: description.trim(),
      });
      router.replace('/(tabs)/my-reports');
    } catch {
      setError('신고를 등록하지 못했어요. 입력 내용을 보존했으니 잠시 후 다시 시도해 주세요.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()} style={styles.backButton} accessibilityLabel="뒤로">
            <Text style={styles.backGlyph}>‹</Text>
          </Pressable>
          <View style={styles.headerText}><Text style={styles.headerTitle}>{type === 'lost' ? '분실 신고' : '습득 등록'}</Text></View>
        </View>

        <ScrollView style={styles.flex} contentContainerStyle={styles.formContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          <View style={styles.typeSwitch}>
            <Pressable onPress={() => setType('lost')} style={({ pressed }) => [styles.typeOption, type === 'lost' && styles.typeOptionLost, pressed && styles.typeOptionPressed]}>
              <Text style={styles.typeOptionIcon}>−</Text><Text style={[styles.typeOptionText, type === 'lost' && styles.typeOptionTextSelected]}>잃어버렸어요</Text>
            </Pressable>
            <Pressable onPress={() => setType('found')} style={({ pressed }) => [styles.typeOption, type === 'found' && styles.typeOptionFound, pressed && styles.typeOptionPressed]}>
              <Text style={[styles.typeOptionIcon, type === 'found' && styles.foundIcon]}>＋</Text><Text style={[styles.typeOptionText, type === 'found' && styles.typeOptionTextFound]}>주웠어요</Text>
            </Pressable>
          </View>

          <View style={styles.sectionIntro}>
            <Text style={styles.sectionTitle}>어떤 물건인가요?</Text>
          </View>
          <Text style={styles.fieldLabel}>물건 종류 <Text style={styles.asterisk}>*</Text></Text>
          <View style={styles.choiceWrap}>
            {itemTypes.map((value) => <Choice key={value} label={value} selected={itemType === value} onPress={() => setItemType(value)} />)}
          </View>

          <Field label="물건 이름" required value={itemName} onChangeText={setItemName} placeholder="예: 에어팟 프로, 카드 지갑" />
          <Field label="색상" required value={color} onChangeText={setColor} placeholder="예: 흰색, 네이비" />

          <View style={styles.sectionIntroLocation}>
            <Text style={styles.sectionTitle}>언제, 어디서인가요?</Text>
          </View>
          <Text style={styles.fieldLabel}>건물 <Text style={styles.asterisk}>*</Text></Text>
          <View style={styles.choiceWrap}>
            {buildings.map((value) => <Choice key={value} label={value} selected={building === value} onPress={() => { setBuilding(value); setFloor(''); setLocationDetail(''); }} />)}
          </View>
          <Text style={styles.fieldLabel}>층 <Text style={styles.asterisk}>*</Text></Text>
          <View style={styles.choiceWrap}>
            {floors.map((value) => <Choice key={value} label={value} selected={floor === value} onPress={() => { setFloor(value); setLocationDetail(''); }} />)}
          </View>
          {building && floor ? (
            <Field label="상세 위치" required value={locationDetail} onChangeText={setLocationDetail} placeholder="예: 416호 강의실, 계단 옆, 엘리베이터 앞" />
          ) : null}

          <View style={styles.fieldBlock}>
            <View style={styles.dateFieldHeading}>
              <Text style={styles.calendarLabel}>날짜 <Text style={styles.asterisk}>*</Text></Text>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: date === null }}
                onPress={() => setDate(null)}
                style={({ pressed }) => [styles.unknownDateButton, date === null && styles.unknownDateButtonSelected, pressed && styles.pressed]}
              >
                <Text style={[styles.unknownDateText, date === null && styles.unknownDateTextSelected]}>날짜 모름</Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={date ? `날짜 선택, ${date}` : '날짜 선택'}
              onPress={() => setIsCalendarVisible(true)}
              style={({ pressed }) => [styles.datePickerButton, pressed && styles.pressed]}
            >
              <Text style={styles.datePickerIcon}>▦</Text>
              <Text style={[styles.datePickerValue, date === null && styles.datePickerUnknown]}>
                {date ? `${date.slice(0, 4)}년 ${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일` : '날짜 모름'}
              </Text>
              <Text style={styles.datePickerArrow}>⌄</Text>
            </Pressable>
          </View>

          <Modal visible={isCalendarVisible} transparent animationType="fade" onRequestClose={() => setIsCalendarVisible(false)}>
            <View style={styles.calendarModalRoot}>
              <Pressable style={styles.calendarScrim} onPress={() => setIsCalendarVisible(false)} accessibilityLabel="달력 닫기" />
              <View style={styles.calendarCard}>
                <View style={styles.calendarHeader}>
                  <Pressable accessibilityLabel="이전 달" onPress={() => setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() - 1, 1))} style={styles.calendarArrow}>
                    <Text style={styles.calendarArrowText}>‹</Text>
                  </Pressable>
                  <Text style={styles.calendarMonth}>{calendarMonth.getFullYear()}년 {calendarMonth.getMonth() + 1}월</Text>
                  <Pressable accessibilityLabel="다음 달" onPress={() => setCalendarMonth((current) => new Date(current.getFullYear(), current.getMonth() + 1, 1))} style={styles.calendarArrow}>
                    <Text style={styles.calendarArrowText}>›</Text>
                  </Pressable>
                  <Pressable accessibilityLabel="달력 닫기" onPress={() => setIsCalendarVisible(false)} style={styles.calendarClose}>
                    <Text style={styles.calendarCloseText}>×</Text>
                  </Pressable>
                </View>
                <View style={styles.calendarWeek}>
                  {weekdays.map((weekday, index) => <Text key={weekday} style={[styles.weekday, index === 0 && styles.sundayText]}>{weekday}</Text>)}
                </View>
                {Array.from({ length: 6 }, (_, weekIndex) => (
                  <View key={weekIndex} style={styles.calendarWeek}>
                    {Array.from({ length: 7 }, (_, dayIndex) => {
                      const day = weekIndex * 7 + dayIndex - new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1).getDay() + 1;
                      const daysInMonth = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 0).getDate();
                      if (day < 1 || day > daysInMonth) return <View key={dayIndex} style={styles.calendarDay} />;
                      const selectedDate = `${calendarMonth.getFullYear()}-${String(calendarMonth.getMonth() + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                      const selected = date === selectedDate;
                      return (
                        <Pressable
                          key={dayIndex}
                          accessibilityRole="button"
                          accessibilityLabel={`${calendarMonth.getMonth() + 1}월 ${day}일`}
                          accessibilityState={{ selected }}
                          onPress={() => { setDate(selectedDate); setIsCalendarVisible(false); }}
                          style={[styles.calendarDay, selected && styles.calendarDaySelected]}
                        >
                          <Text style={[styles.calendarDayText, dayIndex === 0 && styles.sundayText, selected && styles.calendarDayTextSelected]}>{day}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            </View>
          </Modal>

          <View style={styles.sectionIntroPhoto}>
            <Text style={styles.sectionTitle}>사진과 특징</Text>
          </View>
          <View style={styles.photoLabelRow}>
            <Text style={styles.fieldLabel}>사진</Text>
            <Text style={styles.photoCount}>{photoUris.length}/{MAX_PHOTOS}</Text>
          </View>
          <View style={styles.photoGrid}>
            {photoUris.map((uri) => (
              <View key={uri} style={styles.photoThumbWrap}>
                <Image source={{ uri }} style={styles.photoThumb} resizeMode="cover" />
                <Pressable accessibilityRole="button" accessibilityLabel="사진 삭제" onPress={() => setPhotoUris((current) => current.filter((photoUri) => photoUri !== uri))} style={styles.photoRemove}>
                  <Text style={styles.photoRemoveText}>×</Text>
                </Pressable>
              </View>
            ))}
            {photoUris.length < MAX_PHOTOS ? (
              <Pressable onPress={choosePhoto} disabled={isPickingPhoto || isSubmitting} style={({ pressed }) => [styles.photoAddButton, (isPickingPhoto || isSubmitting) && styles.photoBoxBusy, pressed && styles.pressed]}>
                {isPickingPhoto ? <ActivityIndicator color={colors.forest} size="small" /> : <>
                  <Text style={styles.photoAddGlyph}>＋</Text>
                  <Text style={styles.photoAddText}>사진 추가</Text>
                </>}
              </Pressable>
            ) : null}
          </View>
          {photoError ? <Text style={styles.errorText}>{photoError}</Text> : null}
          <Text style={styles.fieldLabel}>추가 설명</Text>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder="특징이나 맡겨둔 장소를 적어주세요"
            placeholderTextColor={colors.faint}
            multiline
            textAlignVertical="top"
            style={[styles.input, styles.textArea]}
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <View style={{ height: 16 }} />
        </ScrollView>

        <View style={styles.bottomBar}>
          <Pressable onPress={submit} disabled={isSubmitting || isPickingPhoto} style={({ pressed }) => [styles.submitButton, (isSubmitting || isPickingPhoto) && styles.submitBusy, pressed && styles.pressed]}>
            {isSubmitting ? <><ActivityIndicator color="#FFFFFF" size="small" /><Text style={styles.submitText}>등록 중</Text></> : <><Text style={styles.submitText}>신고 등록하기</Text><Text style={styles.submitArrow}>↗</Text></>}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const [scale] = useState(() => new Animated.Value(1));

  useEffect(() => {
    const animation = Animated.spring(scale, {
      toValue: selected ? 1.035 : 1,
      useNativeDriver: Platform.OS !== 'web',
      speed: 24,
      bounciness: 5,
    });
    animation.start();
    return () => animation.stop();
  }, [scale, selected]);

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.choice, selected && styles.choiceSelected, pressed && styles.choicePressed]}>
        <Text style={[styles.choiceText, selected && styles.choiceTextSelected]}>{label}</Text>
      </Pressable>
    </Animated.View>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  helper,
  required,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  helper?: string;
  required?: boolean;
}) {
  return (
    <View style={styles.fieldBlock}>
      <View style={styles.fieldLabelRow}><Text style={styles.fieldLabel}>{label}{required ? <Text style={styles.asterisk}> *</Text> : null}</Text>{helper ? <Text style={styles.helper}>{helper}</Text> : null}</View>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={colors.faint} style={styles.input} />
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  flex: { flex: 1 },
  header: { alignItems: 'center', backgroundColor: colors.background, flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 11 },
  backButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 14, borderWidth: 1, height: 41, justifyContent: 'center', width: 41 },
  backGlyph: { color: colors.ink, fontSize: 30, lineHeight: 32, marginTop: -2 },
  headerText: { flex: 1, marginLeft: 11 },
  headerTitle: { color: colors.ink, fontSize: 18, fontWeight: '700' },
  formContent: { paddingBottom: 12, paddingHorizontal: 20 },
  typeSwitch: { backgroundColor: colors.paper, borderRadius: 14, flexDirection: 'row', marginBottom: 26, padding: 4 },
  typeOption: { alignItems: 'center', borderRadius: 13, flex: 1, flexDirection: 'row', gap: 7, height: 44, justifyContent: 'center' },
  typeOptionPressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  typeOptionLost: { backgroundColor: colors.coralSoft },
  typeOptionFound: { backgroundColor: colors.blueSoft },
  typeOptionIcon: { color: colors.coral, fontSize: 18, fontWeight: '700' },
  foundIcon: { color: colors.blue },
  typeOptionText: { color: colors.muted, fontSize: 13, fontWeight: '600' },
  typeOptionTextSelected: { color: colors.coral, fontWeight: '700' },
  typeOptionTextFound: { color: colors.blue, fontWeight: '700' },
  sectionIntro: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  sectionIntroLocation: { marginBottom: 15, marginTop: 23 },
  sectionIntroPhoto: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15, marginTop: 25 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.35 },
  asterisk: { color: colors.coral, fontWeight: '700' },
  fieldLabel: { color: colors.ink, fontSize: 13, fontWeight: '600', marginBottom: 9 },
  choiceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 19 },
  choice: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  choiceSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  choicePressed: { opacity: 0.88 },
  choiceText: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  choiceTextSelected: { color: '#FFFFFF' },
  fieldBlock: { marginBottom: 18 },
  fieldLabelRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  helper: { color: colors.faint, fontSize: 11, marginBottom: 8 },
  input: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, color: colors.ink, fontFamily: appFontFamily, fontSize: 14, height: 50, paddingHorizontal: 14 },
  textArea: { height: 92, paddingTop: 12 },
  dateFieldHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 9 },
  unknownDateButton: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 10, borderWidth: 1, paddingHorizontal: 11, paddingVertical: 7 },
  unknownDateButtonSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  unknownDateText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  unknownDateTextSelected: { color: '#FFFFFF' },
  calendarLabel: { color: colors.ink, fontSize: 13, fontWeight: '600' },
  datePickerButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, flexDirection: 'row', height: 50, paddingHorizontal: 14 },
  datePickerIcon: { color: colors.forest, fontSize: 18, marginRight: 11 },
  datePickerValue: { color: colors.ink, flex: 1, fontSize: 14, fontWeight: '500' },
  datePickerUnknown: { color: colors.muted },
  datePickerArrow: { color: colors.muted, fontSize: 18, marginTop: -5 },
  calendarModalRoot: { alignItems: 'center', flex: 1, justifyContent: 'center', padding: 20 },
  calendarScrim: { ...StyleSheet.absoluteFill, backgroundColor: '#1E2D2280' },
  calendarCard: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 21, borderWidth: 1, maxWidth: 360, padding: 16, width: '100%' },
  calendarHeader: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  calendarArrow: { alignItems: 'center', borderRadius: 10, height: 34, justifyContent: 'center', width: 34 },
  calendarArrowText: { color: colors.ink, fontSize: 24, lineHeight: 26 },
  calendarClose: { alignItems: 'center', backgroundColor: colors.paper, borderRadius: 10, height: 34, justifyContent: 'center', width: 34 },
  calendarCloseText: { color: colors.muted, fontSize: 22, lineHeight: 25, marginTop: -2 },
  calendarMonth: { color: colors.ink, fontSize: 14, fontWeight: '700' },
  calendarWeek: { flexDirection: 'row' },
  weekday: { color: colors.muted, fontSize: 11, fontWeight: '600', textAlign: 'center', width: '14.2857%', paddingVertical: 8 },
  sundayText: { color: colors.coral },
  calendarDay: { alignItems: 'center', aspectRatio: 1, justifyContent: 'center', width: '14.2857%' },
  calendarDaySelected: { backgroundColor: colors.forest, borderRadius: 30 },
  calendarDayText: { color: colors.ink, fontSize: 12 },
  calendarDayTextSelected: { color: '#FFFFFF', fontWeight: '700' },
  photoLabelRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 9 },
  photoCount: { color: colors.muted, fontSize: 11 },
  photoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 9, marginBottom: 19 },
  photoThumbWrap: { height: 76, position: 'relative', width: 76 },
  photoThumb: { backgroundColor: colors.paper, borderRadius: 12, height: '100%', width: '100%' },
  photoRemove: { alignItems: 'center', backgroundColor: '#26352FCC', borderRadius: 10, height: 22, justifyContent: 'center', position: 'absolute', right: 4, top: 4, width: 22 },
  photoRemoveText: { color: '#FFFFFF', fontSize: 18, lineHeight: 20 },
  photoAddButton: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 12, borderStyle: 'dashed', borderWidth: 1, height: 76, justifyContent: 'center', width: 76 },
  photoAddGlyph: { color: colors.forest, fontSize: 22, lineHeight: 24 },
  photoAddText: { color: colors.muted, fontSize: 10, marginTop: 3 },
  photoBoxBusy: { opacity: 0.7 },
  errorText: { color: '#B74835', fontSize: 11, fontWeight: '700', marginTop: 4 },
  bottomBar: { backgroundColor: colors.background, borderTopColor: colors.line, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 11, paddingBottom: 8 },
  submitButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 16, flexDirection: 'row', height: 52, justifyContent: 'center' },
  submitBusy: { opacity: 0.7 },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  submitArrow: { color: colors.lime, fontSize: 16, fontWeight: '700', marginLeft: 9 },
  pressed: { opacity: 0.85 },
});
