const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ts = require('typescript');

function compile(file) {
  return ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
}

// Exercise the actual services, replacing only Supabase and the native browser boundary.
const authSource = compile('services/auth.ts');
const browserSource = compile('services/googleSignIn.ts');
const cryptoSource = compile('lib/authCrypto.ts');
const user = { id: 'google-user', email: 'student@example.com', is_anonymous: false, app_metadata: { provider: 'google', providers: ['google'] } };
const session = { user };
const passwordSession = { user: { ...user, app_metadata: { provider: 'email', providers: ['email'] } } };
const redirectTo = 'joongbufind://auth/callback';
const oauthUrl = 'https://project.supabase.co/auth/v1/authorize?provider=google';

function runModule(source, dependencies, globals = {}) {
  const exports = {};
  vm.runInNewContext(source, {
    exports, Error, TypeError, Promise, URL, URLSearchParams, ...globals,
    require: (name) => {
      assert.ok(name in dependencies, `Unexpected module: ${name}`);
      return dependencies[name];
    },
  });
  return exports;
}

function loadAuth(methods = {}) {
  const client = { auth: new Proxy(methods, {
    get(target, name) {
      if (!(name in target)) throw new Error(`Unexpected auth call: ${String(name)}`);
      return target[name];
    },
  }) };
  return runModule(authSource, { '../lib/supabase': { getSupabaseClient: () => client } });
}

function loadBrowser({ auth, browser, environment = 'standalone', platform = 'android' }) {
  return runModule(browserSource, {
    './auth': auth,
    'expo-auth-session': { makeRedirectUri: (options) => { assert.equal(options.scheme, 'joongbufind'); assert.equal(options.path, 'auth/callback'); return options.native; } },
    'expo-constants': { __esModule: true, default: { executionEnvironment: environment }, ExecutionEnvironment: { StoreClient: 'storeClient' } },
    'expo-web-browser': browser,
    'react-native': { Platform: { OS: platform } },
  });
}

const savedSession = (value) => async () => ({ data: { session: value }, error: null });

test('Google identities are accepted and password, anonymous and other providers are rejected', () => {
  const auth = loadAuth();
  assert.equal(auth.isGoogleSession(session), true);
  assert.equal(auth.isGoogleSession({ user: { ...user, app_metadata: { providers: ['email', 'google'] } } }), true);
  assert.equal(auth.isGoogleSession({ user: { ...user, app_metadata: {}, identities: [{ provider: 'google' }] } }), true);
  for (const value of [null, passwordSession, { user: { ...user, is_anonymous: true } }, { user: { ...user, app_metadata: { provider: 'github' } } }]) {
    assert.equal(auth.isGoogleSession(value), false);
  }
});

test('startup restores the same Google account and preserves a logged-out state', async () => {
  for (const value of [session, null]) {
    const auth = loadAuth({ getSession: savedSession(value) });
    assert.equal(await auth.restoreGoogleSession(), value);
  }
});

test('legacy guest and password sessions end locally without deleting accounts or reports', async () => {
  for (const value of [passwordSession, { user: { is_anonymous: true } }]) {
    let signedOut = false;
    const auth = loadAuth({
      getSession: savedSession(value),
      signOut: async (options) => { assert.equal(options.scope, 'local'); signedOut = true; return { error: null }; },
    });
    assert.equal(await auth.restoreGoogleSession(), null);
    assert.equal(signedOut, true);
  }
});

test('failed session cleanup blocks access and exposes the failure for retry', async () => {
  const failure = new Error('cleanup unavailable');
  const auth = loadAuth({ getSession: savedSession(passwordSession), signOut: async () => ({ error: failure }) });
  await assert.rejects(auth.restoreGoogleSession(), (error) => error === failure);
});

test('data access preserves the Google user ID and rejects unauthenticated or password users', async () => {
  const auth = loadAuth({ getSession: savedSession(session) });
  assert.equal(await auth.requireAuthenticatedUser(), user);
  for (const value of [null, passwordSession, { user: { is_anonymous: true } }]) {
    await assert.rejects(loadAuth({ getSession: savedSession(value) }).requireAuthenticatedUser(), /구글로 로그인/);
  }
});

test('OAuth requests Google only, the app callback, an account chooser and manual browser opening', async () => {
  let request;
  const auth = loadAuth({ signInWithOAuth: async (input) => { request = input; return { data: { url: oauthUrl }, error: null }; } });
  assert.equal(await auth.createGoogleSignInUrl(redirectTo), oauthUrl);
  assert.equal(request.provider, 'google');
  assert.equal(request.options.redirectTo, redirectTo);
  assert.equal(request.options.skipBrowserRedirect, true);
  assert.equal(request.options.queryParams.prompt, 'select_account');
});

test('OAuth setup failures and missing URLs are not treated as successful logins', async () => {
  const failure = { code: 'provider_disabled' };
  await assert.rejects(loadAuth({ signInWithOAuth: async () => ({ data: {}, error: failure }) }).createGoogleSignInUrl(redirectTo), (error) => error === failure);
  await assert.rejects(loadAuth({ signInWithOAuth: async () => ({ data: { url: null }, error: null }) }).createGoogleSignInUrl(redirectTo), /화면을 열지 못/);
});

test('callback parsing accepts only the intended app protocol, host and path', () => {
  const auth = loadAuth();
  assert.equal(auth.getGoogleCallbackCode(`${redirectTo}?code=valid-code`, redirectTo), 'valid-code');
  for (const url of ['https://auth/callback?code=code', 'joongbufind://other/callback?code=code', 'joongbufind://auth/other?code=code']) {
    assert.throws(() => auth.getGoogleCallbackCode(url, redirectTo), /로그인 결과의 주소/);
  }
});

test('callback denial and expired state are recognized in both query strings and fragments', () => {
  const auth = loadAuth();
  assert.throws(() => auth.getGoogleCallbackCode(`${redirectTo}?error=access_denied`, redirectTo), /취소/);
  assert.throws(() => auth.getGoogleCallbackCode(`${redirectTo}#error_code=flow_state_expired`, redirectTo), /로그인 시간이/);
  assert.throws(() => auth.getGoogleCallbackCode(redirectTo, redirectTo), /결과를 받지 못/);
});

test('browser and deep-link completion exchange one single-use code once', async () => {
  let calls = 0;
  let finish;
  let onExchangeStarted;
  const exchangeStarted = new Promise((resolve) => { onExchangeStarted = resolve; });
  const auth = loadAuth({
    getSession: savedSession(null),
    exchangeCodeForSession: (code) => { calls++; assert.equal(code, 'callback-code'); return new Promise((resolve) => { finish = resolve; onExchangeStarted(); }); },
  });
  const first = auth.completeGoogleSignIn('callback-code');
  const second = auth.completeGoogleSignIn('callback-code');
  assert.equal(first, second);
  await exchangeStarted;
  finish({ data: { session }, error: null });
  await Promise.all([first, second]);
  assert.equal(calls, 1);
});

test('an already-established Google session is not exchanged again after a screen remount', async () => {
  const auth = loadAuth({ getSession: savedSession(session) });
  await auth.completeGoogleSignIn('already-consumed-code');
});

test('an empty code is rejected before calling Supabase', async () => {
  await assert.rejects(loadAuth().completeGoogleSignIn(' '), /결과를 받지 못/);
});

test('an expired callback can be retried without leaving an unhandled rejection', async () => {
  let calls = 0;
  const failure = { code: 'flow_state_expired' };
  const auth = loadAuth({ getSession: savedSession(null), exchangeCodeForSession: async () => {
    calls++;
    return calls === 1 ? { data: { session: null }, error: failure } : { data: { session }, error: null };
  } });
  await assert.rejects(auth.completeGoogleSignIn('code'), (error) => error === failure);
  await auth.completeGoogleSignIn('code');
  assert.equal(calls, 2);
});

test('a non-Google result is rejected and the unintended session is cleared', async () => {
  let signedOut = false;
  const auth = loadAuth({
    getSession: savedSession(null),
    exchangeCodeForSession: async () => ({ data: { session: passwordSession }, error: null }),
    signOut: async () => { signedOut = true; return { error: null }; },
  });
  await assert.rejects(auth.completeGoogleSignIn('code'), /구글 계정으로 다시/);
  assert.equal(signedOut, true);
});

test('browser success uses the returned callback and completes Supabase authentication', async () => {
  let completed = false;
  const core = loadAuth();
  const service = loadBrowser({
    auth: { createGoogleSignInUrl: async (redirect) => { assert.equal(redirect, redirectTo); return oauthUrl; }, getGoogleCallbackCode: core.getGoogleCallbackCode, completeGoogleSignIn: async (code) => { assert.equal(code, 'code'); completed = true; } },
    browser: { openAuthSessionAsync: async (url, redirect) => { assert.equal(url, oauthUrl); assert.equal(redirect, redirectTo); return { type: 'success', url: `${redirect}?code=code` }; } },
  });
  assert.equal(await service.signInWithGoogle(), true);
  assert.equal(completed, true);
});

test('cancelling or dismissing the Google browser does not create a session', async () => {
  for (const type of ['cancel', 'dismiss']) {
    const service = loadBrowser({ auth: { createGoogleSignInUrl: async () => oauthUrl }, browser: { openAuthSessionAsync: async () => ({ type }) } });
    assert.equal(await service.signInWithGoogle(), false);
  }
});

test('double taps open only one Google sign-in flow', async () => {
  let calls = 0;
  let finish;
  let onBrowserOpened;
  const browserOpened = new Promise((resolve) => { onBrowserOpened = resolve; });
  const service = loadBrowser({
    auth: { createGoogleSignInUrl: async () => { calls++; return oauthUrl; } },
    browser: { openAuthSessionAsync: () => new Promise((resolve) => { finish = resolve; onBrowserOpened(); }) },
  });
  const first = service.signInWithGoogle();
  const second = service.signInWithGoogle();
  assert.equal(first, second);
  await browserOpened;
  finish({ type: 'cancel' });
  await Promise.all([first, second]);
  assert.equal(calls, 1);
});

test('Expo Go shows an actionable build requirement before opening an unusable OAuth flow', async () => {
  const service = loadBrowser({ auth: {}, browser: {}, environment: 'storeClient' });
  await assert.rejects(service.signInWithGoogle(), /개발 빌드 또는 APK/);
});

test('browser launch failure can be retried', async () => {
  let calls = 0;
  const failure = new Error('browser unavailable');
  const service = loadBrowser({ auth: { createGoogleSignInUrl: async () => oauthUrl }, browser: { openAuthSessionAsync: async () => {
    calls++;
    if (calls === 1) throw failure;
    return { type: 'cancel' };
  } } });
  await assert.rejects(service.signInWithGoogle(), (error) => error === failure);
  assert.equal(await service.signInWithGoogle(), false);
});

test('logout ends only this device session and exposes failures for retry', async () => {
  await loadAuth({ signOut: async (options) => { assert.equal(options.scope, 'local'); return { error: null }; } }).signOut();
  const failure = new Error('offline');
  await assert.rejects(loadAuth({ signOut: async () => ({ error: failure }) }).signOut(), (error) => error === failure);
});

test('connection and OAuth failures have Korean messages', () => {
  const auth = loadAuth();
  assert.match(auth.getAuthErrorMessage(new TypeError('fetch failed')), /인터넷 연결/);
  assert.match(auth.getAuthErrorMessage({ code: 'provider_disabled' }), /앱 관리자/);
  assert.match(auth.getAuthErrorMessage({ code: 'access_denied' }), /취소/);
  assert.match(auth.getAuthErrorMessage({ code: 'bad_oauth_state' }), /다시 시작/);
  assert.match(auth.getAuthErrorMessage({ status: 500 }), /잠시 후 다시/);
});

function installNativeCrypto(existing, platform = 'android') {
  let digestCalls = 0;
  const digestResult = new ArrayBuffer(32);
  const exports = runModule(`${cryptoSource}\nexports.installAuthCrypto(); exports.crypto = globalThis.crypto;`, {
    'expo-crypto': {
      CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
      digest: async (algorithm, data) => { assert.equal(algorithm, 'SHA-256'); assert.ok(data instanceof Uint8Array); digestCalls++; return digestResult; },
      getRandomValues: (array) => { array.fill(7); return array; },
      randomUUID: () => 'native-uuid',
    },
    'react-native': { Platform: { OS: platform } },
  }, { crypto: existing });
  return { crypto: exports.crypto, digestResult, digestCalls: () => digestCalls };
}

test('native PKCE gets random values and SHA-256 through the Expo module', async () => {
  const installed = installNativeCrypto(undefined);
  const bytes = new Uint8Array(32);
  assert.equal(installed.crypto.getRandomValues(bytes), bytes);
  assert.equal(bytes[0], 7);
  assert.equal(installed.crypto.randomUUID(), 'native-uuid');
  assert.equal(await installed.crypto.subtle.digest('SHA-256', bytes), installed.digestResult);
  assert.equal(installed.digestCalls(), 1);
  await assert.rejects(installed.crypto.subtle.digest('unsupported', bytes), /지원하지 않는 인증/);
});

test('adding native digest support preserves an existing crypto implementation', async () => {
  const nativeRandomValues = (array) => array;
  const existing = { getRandomValues: nativeRandomValues, marker: 'existing' };
  const installed = installNativeCrypto(existing);
  assert.equal(installed.crypto, existing);
  assert.equal(installed.crypto.getRandomValues, nativeRandomValues);
  assert.equal(installed.crypto.marker, 'existing');
  await installed.crypto.subtle.digest({ name: 'SHA-256' }, new Uint8Array(1));
  assert.equal(installed.digestCalls(), 1);
});

test('browser and complete native WebCrypto implementations remain unchanged', () => {
  const nativeDigest = async () => new ArrayBuffer(32);
  const existing = { getRandomValues: () => {}, randomUUID: () => 'existing', subtle: { digest: nativeDigest } };
  const native = installNativeCrypto(existing);
  assert.equal(native.crypto.subtle.digest, nativeDigest);
  const web = installNativeCrypto(existing, 'web');
  assert.equal(web.crypto, existing);
  assert.equal(web.digestCalls(), 0);
  assert.equal(installNativeCrypto(undefined, 'web').crypto, undefined);
});

test('the installed adapter lets the real Supabase SDK create an S256 OAuth request', async () => {
  const { createClient } = require('@supabase/supabase-js');
  const installed = installNativeCrypto(undefined);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  const storage = new Map();
  Object.defineProperty(globalThis, 'crypto', { configurable: true, value: installed.crypto });
  try {
    const client = createClient('https://example.supabase.co', 'test-publishable-key', {
      auth: {
        flowType: 'pkce',
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
        storage: { getItem: (key) => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value), removeItem: (key) => storage.delete(key) },
      },
    });
    const { data, error } = await client.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: true } });
    assert.equal(error, null);
    assert.equal(new URL(data.url).searchParams.get('code_challenge_method'), 's256');
    assert.equal(installed.digestCalls(), 1);
    await client.auth.stopAutoRefresh();
  } finally {
    if (original) Object.defineProperty(globalThis, 'crypto', original);
    else Reflect.deleteProperty(globalThis, 'crypto');
  }
});
