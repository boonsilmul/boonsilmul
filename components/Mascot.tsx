import { Animated, Image, Platform } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
import { useEffect, useState } from 'react';

export function Mascot({
  variant = 'full',
  width = 120,
  height = 128,
  animated = false,
  style,
}: {
  variant?: 'full' | 'curious' | 'happy';
  width?: number;
  height?: number;
  animated?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const [float] = useState(() => new Animated.Value(0));
  const source = variant === 'curious'
    ? require('../assets/mascot-curious.png')
    : variant === 'happy'
      ? require('../assets/mascot-happy.png')
      : require('../assets/mascot.png');

  useEffect(() => {
    if (!animated) return;
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(float, { toValue: 1, duration: 1500, useNativeDriver: Platform.OS !== 'web' }),
        Animated.timing(float, { toValue: 0, duration: 1500, useNativeDriver: Platform.OS !== 'web' }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [animated, float]);

  const animatedStyle = animated
    ? { transform: [{ translateY: float.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }] }
    : undefined;

  return (
    <Animated.View style={[{ width, height }, style, animatedStyle]}>
      <Image
        source={source}
        resizeMode="contain"
        accessibilityLabel={variant === 'happy' ? '기뻐하는 분실물 탐정 캐릭터' : '돋보기와 열쇠를 든 분실물 탐정 캐릭터'}
        style={{ width: '100%', height: '100%' }}
      />
    </Animated.View>
  );
}
