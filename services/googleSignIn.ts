import { makeRedirectUri } from 'expo-auth-session';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { completeGoogleSignIn, createGoogleSignInUrl, getGoogleCallbackCode } from './auth';

export function getGoogleRedirectUri(): string {
  return makeRedirectUri({
    scheme: 'joongbufind',
    path: 'auth/callback',
    native: 'joongbufind://auth/callback',
  });
}

let pendingGoogleSignIn: Promise<boolean> | null = null;

async function openGoogleSignIn(): Promise<boolean> {
  if (Platform.OS !== 'web' && Constants.executionEnvironment === ExecutionEnvironment.StoreClient) {
    throw new Error('구글 로그인은 설치된 앱에서 사용할 수 있어요. 테스트할 때는 개발 빌드 또는 APK를 설치해 주세요.');
  }

  const redirectTo = getGoogleRedirectUri();
  const url = await createGoogleSignInUrl(redirectTo);
  const result = await WebBrowser.openAuthSessionAsync(url, redirectTo);
  if (result.type === 'cancel' || result.type === 'dismiss') return false;
  if (result.type !== 'success') throw new Error('구글 로그인 화면을 열지 못했어요. 다시 시도해 주세요.');

  const code = getGoogleCallbackCode(result.url, redirectTo);
  await completeGoogleSignIn(code);
  return true;
}

export function signInWithGoogle(): Promise<boolean> {
  if (pendingGoogleSignIn) return pendingGoogleSignIn;
  const promise = openGoogleSignIn();
  pendingGoogleSignIn = promise;
  void promise.finally(() => {
    if (pendingGoogleSignIn === promise) pendingGoogleSignIn = null;
  }).catch(() => {});
  return promise;
}
