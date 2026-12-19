import type { Session, User } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabase';

export function isGoogleSession(session: Session | null): session is Session {
  if (!session || session.user.is_anonymous) return false;
  const { app_metadata: metadata, identities } = session.user;
  return metadata?.provider === 'google'
    || (Array.isArray(metadata?.providers) && metadata.providers.includes('google'))
    || Boolean(identities?.some((identity) => identity.provider === 'google'));
}

export async function restoreGoogleSession(): Promise<Session | null> {
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw error;
  if (data.session && !isGoogleSession(data.session)) {
    // End legacy guest/password sessions on this device; preserve their reports and accounts.
    await signOut();
    return null;
  }
  return data.session;
}

export async function requireAuthenticatedUser(): Promise<User> {
  const { data, error } = await getSupabaseClient().auth.getSession();
  if (error) throw error;
  if (!isGoogleSession(data.session)) throw new Error('구글로 로그인한 뒤 이용해 주세요.');
  return data.session.user;
}

export async function createGoogleSignInUrl(redirectTo: string): Promise<string> {
  const { data, error } = await getSupabaseClient().auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo,
      skipBrowserRedirect: true,
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error) throw error;
  if (!data.url) throw new Error('구글 로그인 화면을 열지 못했어요. 다시 시도해 주세요.');
  return data.url;
}

export function getGoogleCallbackCode(callbackUrl: string, redirectTo: string): string {
  const callback = new URL(callbackUrl);
  const expected = new URL(redirectTo);
  if (callback.protocol !== expected.protocol || callback.host !== expected.host || callback.pathname !== expected.pathname) {
    throw new Error('로그인 결과의 주소를 확인할 수 없어요. 다시 로그인해 주세요.');
  }
  const fragment = new URLSearchParams(callback.hash.slice(1));
  const errorCode = callback.searchParams.get('error_code') ?? fragment.get('error_code')
    ?? callback.searchParams.get('error') ?? fragment.get('error');
  if (errorCode) throw new Error(getAuthErrorMessage({ code: errorCode }));
  const code = callback.searchParams.get('code');
  if (!code) throw new Error('구글 로그인 결과를 받지 못했어요. 다시 시도해 주세요.');
  return code;
}

let pendingSignIn: { code: string; promise: Promise<void> } | null = null;

export function completeGoogleSignIn(code: string): Promise<void> {
  if (!code.trim()) return Promise.reject(new Error('구글 로그인 결과를 받지 못했어요. 다시 시도해 주세요.'));
  if (pendingSignIn?.code === code) return pendingSignIn.promise;
  const promise = (async () => {
    const auth = getSupabaseClient().auth;
    const { data: saved, error: sessionError } = await auth.getSession();
    if (sessionError) throw sessionError;
    // The deep-link screen and browser completion may both receive the same result.
    if (isGoogleSession(saved.session)) return;
    const { data, error } = await auth.exchangeCodeForSession(code);
    if (error) throw error;
    if (!isGoogleSession(data.session)) {
      if (data.session) await signOut();
      throw new Error('구글 계정으로 다시 로그인해 주세요.');
    }
  })();
  pendingSignIn = { code, promise };
  void promise.finally(() => {
    if (pendingSignIn?.promise === promise) pendingSignIn = null;
  }).catch(() => {});
  return promise;
}

export async function signOut(): Promise<void> {
  const { error } = await getSupabaseClient().auth.signOut({ scope: 'local' });
  if (error) throw error;
}

export function getAuthErrorMessage(error: unknown): string {
  const code = error && typeof error === 'object' && 'code' in error ? error.code : null;
  switch (code) {
    case 'provider_disabled':
    case 'oauth_provider_not_supported': return '현재 구글 로그인을 이용할 수 없어요. 앱 관리자에게 문의해 주세요.';
    case 'access_denied': return '구글 로그인이 취소됐어요. 다시 시도할 수 있어요.';
    case 'over_request_rate_limit': return '요청이 많아 잠시 쉬어야 해요. 잠시 후 다시 시도해 주세요.';
    case 'signup_disabled': return '현재 새 계정으로 가입할 수 없어요. 잠시 후 다시 시도해 주세요.';
    case 'bad_oauth_state':
    case 'bad_oauth_callback':
    case 'flow_state_expired':
    case 'flow_state_not_found':
    case 'bad_code_verifier': return '로그인 시간이 지났거나 요청이 바뀌었어요. 구글 로그인을 다시 시작해 주세요.';
    case 'provider_email_needs_verification': return '구글 계정에서 이메일 확인을 마친 뒤 다시 로그인해 주세요.';
  }
  if (error instanceof TypeError || (error instanceof Error && error.name === 'AuthRetryableFetchError')) {
    return '서버에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요.';
  }
  if (error instanceof Error && !('status' in error)) return error.message;
  return '구글 로그인을 완료하지 못했어요. 잠시 후 다시 시도해 주세요.';
}
