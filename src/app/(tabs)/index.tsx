import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AppText as Text } from '../../../components/AppText';
import { EntranceView } from '../../../components/ui';
import { Mascot } from '../../../components/Mascot';
import { colors, radius } from '../../../components/theme';

type StartActionProps = {
  icon: string;
  title: string;
  description: string;
  onPress: () => void;
  tone: 'primary' | 'green' | 'plain';
  delay: number;
};

function StartAction({ icon, title, description, onPress, tone, delay }: StartActionProps) {
  return (
    <EntranceView delay={delay}>
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.actionCard, styles[`actionCard_${tone}`], pressed && styles.actionPressed]}
      >
        <View style={[styles.actionIcon, styles[`actionIcon_${tone}`]]}>
          <Text style={[styles.actionGlyph, styles[`actionGlyph_${tone}`]]}>{icon}</Text>
        </View>
        <View style={styles.actionCopy}>
          <Text style={[styles.actionTitle, tone === 'primary' && styles.actionTitlePrimary]}>{title}</Text>
          <Text style={[styles.actionDescription, tone === 'primary' && styles.actionDescriptionPrimary]}>{description}</Text>
        </View>
        <View style={[styles.arrowWrap, tone === 'primary' && styles.arrowWrapPrimary]}>
          <Text style={[styles.actionArrow, tone === 'primary' && styles.actionArrowPrimary]}>↗</Text>
        </View>
      </Pressable>
    </EntranceView>
  );
}

export default function HomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.topBar}>
          <View style={styles.brandLine}>
            <View style={styles.brandMark}><Text style={styles.brandMarkText}>F</Text></View>
            <Text style={styles.brandName}>중부 FIND</Text>
          </View>
          <View style={styles.campusTag}>
            <View style={styles.campusDot} />
            <Text style={styles.campusText}>고양창의캠퍼스</Text>
          </View>
        </View>

        <EntranceView delay={20}>
          <View style={styles.hero}>
            <View style={styles.heroCopy}>
              <Text style={styles.heroEyebrow}>CAMPUS LOST & FOUND</Text>
              <Text style={styles.heroTitle}>잃어버린 물건,{ '\n' }함께 찾아봐요.</Text>
              <Text style={styles.heroDescription}>인농관 · 세종관 분실물 찾기</Text>
            </View>
            <View style={styles.mascotHalo} />
            <Mascot variant="curious" animated width={99} height={109} style={styles.heroMascot} />
            <View style={styles.heroSpark}><Text style={styles.heroSparkText}>✦</Text></View>
          </View>
        </EntranceView>

        <View style={styles.actionHeading}>
          <View>
            <Text style={styles.sectionTitle}>무엇을 도와드릴까요?</Text>
            <Text style={styles.sectionCaption}>필요한 메뉴를 골라 시작해 보세요</Text>
          </View>
        </View>

        <View style={styles.actionList}>
          <StartAction
            icon="−"
            title="분실물 신고하기"
            description="잃어버린 물건의 단서를 남겨요"
            onPress={() => router.push({ pathname: '/new-report', params: { type: 'lost' } })}
            tone="primary"
            delay={80}
          />
          <StartAction
            icon="＋"
            title="습득물 등록하기"
            description="주운 물건의 주인을 함께 찾아요"
            onPress={() => router.push({ pathname: '/new-report', params: { type: 'found' } })}
            tone="green"
            delay={140}
          />
          <StartAction
            icon="⌕"
            title="신고 목록 보기"
            description="캠퍼스에 올라온 신고를 살펴봐요"
            onPress={() => router.push('/reports')}
            tone="plain"
            delay={200}
          />
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.background, flex: 1 },
  content: { flexGrow: 1, paddingBottom: 24, paddingHorizontal: 22 },
  topBar: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', paddingBottom: 23, paddingTop: 9 },
  brandLine: { alignItems: 'center', flexDirection: 'row', gap: 9 },
  brandMark: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: 11, height: 33, justifyContent: 'center', width: 33 },
  brandMarkText: { color: colors.surface, fontSize: 17, fontWeight: '800', letterSpacing: -0.5 },
  brandName: { color: colors.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.5 },
  campusTag: { alignItems: 'center', backgroundColor: colors.paper, borderRadius: radius.pill, flexDirection: 'row', gap: 6, paddingHorizontal: 11, paddingVertical: 8 },
  campusDot: { backgroundColor: colors.forest, borderRadius: radius.pill, height: 6, width: 6 },
  campusText: { color: colors.muted, fontSize: 11, fontWeight: '600' },
  hero: { backgroundColor: colors.forest, borderRadius: 24, minHeight: 188, overflow: 'hidden', paddingBottom: 20, paddingHorizontal: 20, paddingTop: 22, position: 'relative' },
  heroCopy: { maxWidth: '76%', position: 'relative', zIndex: 2 },
  heroEyebrow: { color: '#D9E8D7', fontSize: 10, fontWeight: '700', letterSpacing: 1.25 },
  heroTitle: { color: '#FFF9EF', fontSize: 25, fontWeight: '800', letterSpacing: -0.8, lineHeight: 33, marginTop: 9 },
  heroDescription: { color: '#E1E9DE', fontSize: 11, marginTop: 9 },
  mascotHalo: { backgroundColor: '#FFFFFF17', borderRadius: 80, height: 125, position: 'absolute', right: -2, top: 35, width: 125 },
  heroMascot: { bottom: 7, position: 'absolute', right: 7, zIndex: 1 },
  heroSpark: { alignItems: 'center', backgroundColor: colors.caramel, borderRadius: radius.pill, height: 23, justifyContent: 'center', position: 'absolute', right: 92, top: 25, transform: [{ rotate: '12deg' }], width: 23, zIndex: 2 },
  heroSparkText: { color: '#FFF9EF', fontSize: 13, fontWeight: '700' },
  actionHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15, marginTop: 29 },
  sectionTitle: { color: colors.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.55 },
  sectionCaption: { color: colors.muted, fontSize: 12, marginTop: 5 },
  actionList: { gap: 11 },
  actionCard: { alignItems: 'center', borderRadius: 19, flexDirection: 'row', minHeight: 82, paddingHorizontal: 14, paddingVertical: 13 },
  actionCard_primary: { backgroundColor: colors.forest },
  actionCard_green: { backgroundColor: colors.limeSoft, borderColor: '#DDE8D9', borderWidth: 1 },
  actionCard_plain: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1 },
  actionIcon: { alignItems: 'center', borderRadius: 14, height: 46, justifyContent: 'center', marginRight: 13, width: 46 },
  actionIcon_primary: { backgroundColor: '#FFFFFF20' },
  actionIcon_green: { backgroundColor: '#DDE9D9' },
  actionIcon_plain: { backgroundColor: colors.caramelSoft },
  actionGlyph: { fontSize: 24, fontWeight: '600', lineHeight: 28 },
  actionGlyph_primary: { color: '#FFFFFF' },
  actionGlyph_green: { color: colors.forest },
  actionGlyph_plain: { color: colors.caramel },
  actionCopy: { flex: 1 },
  actionTitle: { color: colors.ink, fontSize: 15, fontWeight: '700', letterSpacing: -0.25 },
  actionTitlePrimary: { color: '#FFF9EF' },
  actionDescription: { color: colors.muted, fontSize: 11, marginTop: 4 },
  actionDescriptionPrimary: { color: '#E2EADF' },
  arrowWrap: { alignItems: 'center', backgroundColor: '#F4EFE6', borderRadius: radius.pill, height: 30, justifyContent: 'center', marginLeft: 8, width: 30 },
  arrowWrapPrimary: { backgroundColor: '#FFFFFF20' },
  actionArrow: { color: colors.muted, fontSize: 16, lineHeight: 18 },
  actionArrowPrimary: { color: '#FFFFFF' },
  actionPressed: { opacity: 0.91, transform: [{ scale: 0.985 }] },
});
