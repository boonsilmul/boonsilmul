import { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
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
const generalPlaces = ['흡연장', '강의실', '복도', '화장실', '계단/엘리베이터', '기타'];
const campusFacilities: Record<string, Record<string, string[]>> = {
  인농관: { '4층': ['카페테리아'] },
  세종관: {
    '1층': ['도서관'],
    '2층': ['도서관'],
    '3층': ['카페테리아', '학식식당', '편의점'],
  },
};

function getSpecificPlaces(building: string, floor: string) {
  if (!building || !floor) return [];
  const buildingFacilities = campusFacilities[building] ?? {};
  const facilityNames = floor === '층 모름'
    ? Object.values(buildingFacilities).flat()
    : buildingFacilities[floor] ?? [];
  return [...new Set([...facilityNames, ...generalPlaces])];
}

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
  const [specificPlace, setSpecificPlace] = useState('');
  const [customPlace, setCustomPlace] = useState('');
  const [locationDetail, setLocationDetail] = useState('');
  const [date, setDate] = useState(today());
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [isPickingPhoto, setIsPickingPhoto] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const availablePlaces = getSpecificPlaces(building, floor);

  const choosePhoto = async () => {
    if (isPickingPhoto || isSubmitting) return;
    setPhotoError('');
    setIsPickingPhoto(true);
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.75,
      });
      if (!result.canceled) setPhotoUri(result.assets[0]?.uri ?? null);
    } catch {
      setPhotoError('사진을 불러오지 못했어요. 권한을 확인하고 다시 시도해 주세요.');
    } finally {
      setIsPickingPhoto(false);
    }
  };

  const submit = async () => {
    if (isSubmitting || isPickingPhoto) return;
    const finalPlace = specificPlace === '기타' ? customPlace.trim() : specificPlace;
    const finalLocation = [building, floor, finalPlace, locationDetail.trim()].filter(Boolean).join(' · ');
    if (!itemType || !itemName.trim() || !color.trim() || !building || !floor || !finalPlace || !/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
      setError('종류, 물건 이름, 색상, 장소와 날짜를 확인해 주세요.');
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
        date: date.trim(),
        photoUri,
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
          <View style={styles.headerText}><Text style={styles.headerTitle}>새 신고</Text><Text style={styles.headerSub}>탐정 노트에 단서를 적어주세요</Text></View>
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
            <Text style={styles.required}>필수 정보 <Text style={styles.asterisk}>*</Text></Text>
          </View>
          <Text style={styles.fieldLabel}>물건 종류 <Text style={styles.asterisk}>*</Text></Text>
          <View style={styles.choiceWrap}>
            {itemTypes.map((value) => <Choice key={value} label={value} selected={itemType === value} onPress={() => setItemType(value)} />)}
          </View>

          <Field label="물건 이름" required value={itemName} onChangeText={setItemName} placeholder="예: 에어팟 프로, 카드 지갑" />
          <Field label="색상" required value={color} onChangeText={setColor} placeholder="예: 흰색, 네이비" />

          <View style={styles.sectionIntroLocation}>
            <Text style={styles.sectionTitle}>언제, 어디서인가요?</Text>
            <Text style={styles.required}>필수 정보 <Text style={styles.asterisk}>*</Text></Text>
          </View>
          <Text style={styles.fieldLabel}>건물 <Text style={styles.asterisk}>*</Text></Text>
          <View style={styles.choiceWrap}>
            {buildings.map((value) => <Choice key={value} label={value} selected={building === value} onPress={() => { setBuilding(value); setFloor(''); setSpecificPlace(''); setCustomPlace(''); }} />)}
          </View>
          <Text style={styles.fieldLabel}>층 <Text style={styles.asterisk}>*</Text></Text>
          <View style={styles.choiceWrap}>
            {floors.map((value) => <Choice key={value} label={value} selected={floor === value} onPress={() => { setFloor(value); setSpecificPlace(''); setCustomPlace(''); }} />)}
          </View>
          <Text style={styles.fieldLabel}>세부 장소 <Text style={styles.asterisk}>*</Text></Text>
          {building && floor ? (
            <View style={styles.choiceWrap}>
              {availablePlaces.map((value) => <Choice key={value} label={value} selected={specificPlace === value} onPress={() => setSpecificPlace(value)} />)}
            </View>
          ) : <Text style={styles.locationHint}>건물과 층을 먼저 선택하면 장소를 고를 수 있어요.</Text>}
          {specificPlace === '기타' ? <Field label="세부 장소 직접 입력" required value={customPlace} onChangeText={setCustomPlace} placeholder="예: 동아리방, 출입구 앞" /> : null}
          <Field label="상세 위치" value={locationDetail} onChangeText={setLocationDetail} placeholder="선택 · 예: 416호, 엘리베이터 옆" />
          <Field label="날짜" required value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" helper="예: 2026-12-19" />

          <View style={styles.sectionIntroPhoto}>
            <Text style={styles.sectionTitle}>사진과 특징</Text>
            <Text style={styles.optional}>선택</Text>
          </View>
          <Text style={styles.fieldLabel}>사진</Text>
          <Pressable onPress={choosePhoto} disabled={isPickingPhoto || isSubmitting} style={({ pressed }) => [styles.photoBox, (isPickingPhoto || isSubmitting) && styles.photoBoxBusy, pressed && styles.pressed]}>
            {photoUri ? (
              <Image source={{ uri: photoUri }} style={styles.photoPreview} resizeMode="cover" />
            ) : (
              <>
                <View style={styles.photoIcon}><Text style={styles.photoGlyph}>＋</Text></View>
                <Text style={styles.photoTitle}>사진을 추가해 주세요</Text>
                <Text style={styles.photoHelp}>후보를 알아보기 쉽도록 물건 사진을 올려주세요</Text>
              </>
            )}
            <View style={styles.photoAction}>
              {isPickingPhoto ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.photoActionText}>{photoUri ? '사진 변경' : '사진 선택'}</Text>}
            </View>
          </Pressable>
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
          <Text style={styles.bottomHint}>신고 내용은 매칭 후보를 찾는 데 사용돼요.</Text>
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
  headerSub: { color: colors.muted, fontSize: 12, marginTop: 3 },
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
  required: { color: colors.muted, fontSize: 11 },
  optional: { color: colors.muted, fontSize: 11 },
  asterisk: { color: colors.coral, fontWeight: '700' },
  fieldLabel: { color: colors.ink, fontSize: 13, fontWeight: '600', marginBottom: 9 },
  choiceWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 19 },
  choice: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, paddingVertical: 10 },
  choiceSelected: { backgroundColor: colors.forest, borderColor: colors.forest },
  choicePressed: { opacity: 0.88 },
  choiceText: { color: colors.muted, fontSize: 12, fontWeight: '500' },
  choiceTextSelected: { color: '#FFFFFF' },
  locationHint: { color: colors.muted, fontSize: 12, lineHeight: 18, marginBottom: 18, marginTop: 2 },
  fieldBlock: { marginBottom: 18 },
  fieldLabelRow: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  helper: { color: colors.faint, fontSize: 11, marginBottom: 8 },
  input: { backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 13, borderWidth: 1, color: colors.ink, fontFamily: appFontFamily, fontSize: 14, height: 50, paddingHorizontal: 14 },
  textArea: { height: 92, paddingTop: 12 },
  photoBox: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 16, borderWidth: 1, justifyContent: 'center', marginBottom: 19, minHeight: 160, overflow: 'hidden', padding: 16, position: 'relative' },
  photoIcon: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: 14, height: 40, justifyContent: 'center', width: 40 },
  photoGlyph: { color: colors.forest, fontSize: 24, lineHeight: 27 },
  photoTitle: { color: colors.ink, fontSize: 14, fontWeight: '600', marginTop: 10 },
  photoHelp: { color: colors.muted, fontSize: 11, marginTop: 5, textAlign: 'center' },
  photoAction: { backgroundColor: colors.forest, borderRadius: 10, marginTop: 12, paddingHorizontal: 14, paddingVertical: 9 },
  photoBoxBusy: { opacity: 0.7 },
  photoActionText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  photoPreview: { height: 190, width: '100%' },
  errorText: { color: '#B74835', fontSize: 11, fontWeight: '700', marginTop: 4 },
  bottomBar: { backgroundColor: colors.background, borderTopColor: colors.line, borderTopWidth: 1, paddingHorizontal: 20, paddingTop: 11, paddingBottom: 8 },
  submitButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 16, flexDirection: 'row', height: 52, justifyContent: 'center' },
  submitBusy: { opacity: 0.7 },
  submitText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  submitArrow: { color: colors.lime, fontSize: 16, fontWeight: '700', marginLeft: 9 },
  bottomHint: { color: colors.muted, fontSize: 11, marginTop: 8, textAlign: 'center' },
  pressed: { opacity: 0.85 },
});
