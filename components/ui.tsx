import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Animated, Easing, Image, Platform, Pressable, StyleSheet, View } from 'react-native';
import { AppText as Text } from './AppText';
import { colors, radius } from './theme';
import type { Report } from './reportTypes';

export const itemEmoji: Record<string, string> = {
  이어폰: '🎧',
  지갑: '👛',
  우산: '☂️',
  카드: '💳',
  휴대폰: '📱',
  가방: '🎒',
  기타: '📦',
};

export function LoadingState({ message = '불러오는 중이에요' }: { message?: string }) {
  return (
    <View accessibilityRole="progressbar" style={styles.asyncStateCard}>
      <ActivityIndicator color={colors.forest} size="small" />
      <Text style={styles.asyncStateText}>{message}</Text>
    </View>
  );
}

export function ErrorState({
  title = '내용을 불러오지 못했어요',
  description = '잠시 후 다시 시도해 주세요.',
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.asyncStateCard}>
      <View style={styles.asyncErrorIcon}><Text style={styles.asyncErrorGlyph}>!</Text></View>
      <Text style={styles.asyncErrorTitle}>{title}</Text>
      <Text style={styles.asyncErrorDescription}>{description}</Text>
      <Pressable onPress={onRetry} style={({ pressed }) => [styles.asyncRetryButton, pressed && styles.pressed]}>
        <Text style={styles.asyncRetryText}>다시 시도</Text>
      </Pressable>
    </View>
  );
}

export function InlineErrorNotice({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <View accessibilityRole="alert" style={styles.inlineErrorNotice}>
      <Text style={styles.inlineErrorMessage} numberOfLines={3}>{message}</Text>
      <Pressable accessibilityRole="button" onPress={onRetry} style={({ pressed }) => [styles.inlineRetryButton, pressed && styles.pressed]}>
        <Text style={styles.inlineRetryText}>다시 시도</Text>
      </Pressable>
    </View>
  );
}

export function ReportTypeBadge({ type }: { type: Report['type'] }) {
  const isLost = type === 'lost';
  return (
    <View style={[styles.typeBadge, { backgroundColor: isLost ? colors.coralSoft : colors.blueSoft }]}>
      <View style={[styles.typeDot, { backgroundColor: isLost ? colors.coral : colors.blue }]} />
      <Text style={[styles.typeBadgeText, { color: isLost ? colors.coral : colors.blue }]}>
        {isLost ? '분실' : '습득'}
      </Text>
    </View>
  );
}

export function ItemVisual({ report, size = 'regular' }: { report: Report; size?: 'regular' | 'large' | 'compact' }) {
  const large = size === 'large';
  const compact = size === 'compact';
  const backgroundColor = report.type === 'lost' ? colors.coralSoft : colors.blueSoft;
  const photoUri = report.photoUris[0] ?? report.photoUri;
  if (photoUri) {
    return (
      <Image
        source={{ uri: photoUri }}
        style={[large ? styles.largeVisual : compact ? styles.compactVisual : styles.itemVisual, { backgroundColor }]}
        resizeMode="cover"
      />
    );
  }
  return (
    <View style={[large ? styles.largeVisual : compact ? styles.compactVisual : styles.itemVisual, { backgroundColor }]}>
      <Text style={large ? styles.largeEmoji : compact ? styles.compactEmoji : styles.itemEmoji}>{itemEmoji[report.itemType] ?? '📦'}</Text>
      {!large && !compact && <View style={styles.imageSparkle}><Text style={styles.sparkleText}>✦</Text></View>}
    </View>
  );
}

export function ReportCard({
  report,
  onPress,
  matchCount,
  bestScore,
  motionKey,
  enterDelay = 0,
}: {
  report: Report;
  onPress: () => void;
  matchCount?: number;
  bestScore?: number;
  motionKey?: string | number;
  enterDelay?: number;
}) {
  return (
    <EntranceView delay={enterDelay} motionKey={motionKey}>
      <Pressable onPress={onPress} style={({ pressed }) => [styles.reportCard, pressed && styles.pressed]}>
        <ItemVisual report={report} />
        <View style={styles.reportContent}>
          <View style={styles.cardMeta}>
            <ReportTypeBadge type={report.type} />
            <Text style={styles.dateText}>{formatDate(report.date)}</Text>
          </View>
          <Text style={styles.reportName} numberOfLines={1}>{report.itemName}</Text>
          <Text style={styles.reportSub} numberOfLines={1}>{report.color} · {report.location}</Text>
          <View style={styles.reportFooter}>
            {report.status === 'returned' ? (
              <Text style={styles.returnedText}>✓ 반환 완료</Text>
            ) : bestScore ? (
              <Text style={styles.matchHint}>✦ 매칭 후보 <Text style={styles.matchStrong}>{bestScore}점</Text></Text>
            ) : (
              <Text style={styles.matchHint}>{matchCount ? `매칭 후보 ${matchCount}건` : '새 신고'}</Text>
            )}
            <Text style={styles.chevron}>›</Text>
          </View>
        </View>
      </Pressable>
    </EntranceView>
  );
}

export function EntranceView({
  children,
  delay = 0,
  motionKey,
}: {
  children: React.ReactNode;
  delay?: number;
  motionKey?: string | number;
}) {
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    progress.setValue(0);
    const animation = Animated.sequence([
      Animated.delay(delay),
      Animated.timing(progress, {
        toValue: 1,
        duration: 260,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      }),
    ]);
    animation.start();
    return () => animation.stop();
  }, [delay, motionKey, progress]);

  return (
    <Animated.View
      style={{
        opacity: progress,
        transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

export function ScoreBadge({ score }: { score: number }) {
  return (
    <View style={styles.scoreBadge}>
      <Text style={styles.scoreSparkle}>✦</Text>
      <Text style={styles.scoreText}>{score}점</Text>
    </View>
  );
}

export function SectionHeading({
  title,
  action,
  onAction,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
}) {
  return (
    <View style={styles.sectionHeading}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {action && onAction ? (
        <Pressable onPress={onAction}><Text style={styles.sectionAction}>{action}  ›</Text></Pressable>
      ) : null}
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  icon,
  disabled,
}: {
  label: string;
  onPress: () => void;
  icon?: string;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [styles.primaryButton, disabled && styles.disabledButton, pressed && !disabled && styles.pressed]}
    >
      {icon ? <Text style={styles.buttonIcon}>{icon}</Text> : null}
      <Text style={styles.primaryButtonText}>{label}</Text>
    </Pressable>
  );
}

export function formatDate(date: string | null) {
  if (!date) return '날짜 모름';
  const [year, month, day] = date.split('-');
  if (!year || !month || !day) return date;
  return `${Number(month)}월 ${Number(day)}일`;
}

const styles = StyleSheet.create({
  typeBadge: { alignItems: 'center', borderRadius: radius.pill, flexDirection: 'row', gap: 5, paddingHorizontal: 9, paddingVertical: 5 },
  typeDot: { borderRadius: radius.pill, height: 5, width: 5 },
  typeBadgeText: { fontSize: 11, fontWeight: '700' },
  itemVisual: { alignItems: 'center', borderRadius: 16, height: 94, justifyContent: 'center', overflow: 'hidden', position: 'relative', width: 94 },
  compactVisual: { alignItems: 'center', borderRadius: 15, height: 66, justifyContent: 'center', overflow: 'hidden', width: 66 },
  largeVisual: { alignItems: 'center', borderRadius: 22, height: 190, justifyContent: 'center', overflow: 'hidden', width: '100%' },
  itemEmoji: { fontSize: 37 },
  compactEmoji: { fontSize: 28 },
  largeEmoji: { fontSize: 74 },
  imageSparkle: { alignItems: 'center', backgroundColor: '#FFFFFFB8', borderRadius: radius.pill, height: 20, justifyContent: 'center', position: 'absolute', right: 8, top: 8, width: 20 },
  sparkleText: { color: colors.forest, fontSize: 12 },
  reportCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 17, borderWidth: 1, flexDirection: 'row', gap: 13, padding: 11 },
  reportContent: { flex: 1, minWidth: 0 },
  cardMeta: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' },
  dateText: { color: colors.faint, fontSize: 11, fontWeight: '500' },
  reportName: { color: colors.ink, fontSize: 16, fontWeight: '700', marginTop: 8 },
  reportSub: { color: colors.muted, fontSize: 12, marginTop: 4 },
  reportFooter: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginTop: 9 },
  returnedText: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  matchHint: { color: colors.muted, fontSize: 11 },
  matchStrong: { color: colors.forest, fontWeight: '700' },
  chevron: { color: '#AAB3AA', fontSize: 21, lineHeight: 21 },
  scoreBadge: { alignItems: 'center', backgroundColor: colors.limeSoft, borderRadius: radius.pill, flexDirection: 'row', gap: 4, paddingHorizontal: 10, paddingVertical: 6 },
  scoreSparkle: { color: colors.forest, fontSize: 11 },
  scoreText: { color: colors.forest, fontSize: 12, fontWeight: '700' },
  sectionHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 13, marginTop: 24 },
  sectionTitle: { color: colors.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.35 },
  sectionAction: { color: colors.forest, fontSize: 12, fontWeight: '700' },
  primaryButton: { alignItems: 'center', backgroundColor: colors.forest, borderRadius: radius.medium, flexDirection: 'row', gap: 8, height: 54, justifyContent: 'center', paddingHorizontal: 18 },
  primaryButtonText: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  buttonIcon: { color: colors.lime, fontSize: 17, fontWeight: '700' },
  disabledButton: { backgroundColor: '#B7C1BA' },
  pressed: { opacity: 0.86, transform: [{ scale: 0.99 }] },
  asyncStateCard: { alignItems: 'center', backgroundColor: colors.surface, borderColor: colors.line, borderRadius: 18, borderWidth: 1, justifyContent: 'center', minHeight: 142, padding: 20 },
  asyncStateText: { color: colors.muted, fontSize: 12, marginTop: 10 },
  asyncErrorIcon: { alignItems: 'center', backgroundColor: colors.coralSoft, borderRadius: 14, height: 36, justifyContent: 'center', width: 36 },
  asyncErrorGlyph: { color: colors.coral, fontSize: 18, fontWeight: '800' },
  asyncErrorTitle: { color: colors.ink, fontSize: 14, fontWeight: '700', marginTop: 11 },
  asyncErrorDescription: { color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 5, textAlign: 'center' },
  asyncRetryButton: { backgroundColor: colors.limeSoft, borderRadius: 11, marginTop: 13, paddingHorizontal: 14, paddingVertical: 9 },
  asyncRetryText: { color: colors.forest, fontSize: 11, fontWeight: '700' },
  inlineErrorNotice: { alignItems: 'center', backgroundColor: colors.coralSoft, borderColor: '#E9C8BD', borderRadius: 13, borderWidth: 1, flexDirection: 'row', gap: 10, marginTop: 12, paddingHorizontal: 12, paddingVertical: 10 },
  inlineErrorMessage: { color: colors.coral, flex: 1, fontSize: 11, lineHeight: 16 },
  inlineRetryButton: { backgroundColor: colors.surface, borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7 },
  inlineRetryText: { color: colors.forest, fontSize: 10, fontWeight: '700' },
});
