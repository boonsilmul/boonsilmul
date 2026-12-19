import { Platform, Text as NativeText } from 'react-native';
import type { TextProps } from 'react-native';

export const appFontFamily = Platform.select({
  web: '"Noto Sans KR", "Malgun Gothic", sans-serif',
  android: 'sans-serif',
  ios: 'Apple SD Gothic Neo',
  default: 'sans-serif',
}) ?? 'sans-serif';

export function AppText({ style, ...props }: TextProps) {
  return <NativeText {...props} style={[{ fontFamily: appFontFamily, letterSpacing: -0.12 }, style]} />;
}
