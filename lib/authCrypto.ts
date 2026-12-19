import { CryptoDigestAlgorithm, digest, getRandomValues, randomUUID } from 'expo-crypto';
import { Platform } from 'react-native';

async function digestSha256(algorithm: AlgorithmIdentifier, data: BufferSource): Promise<ArrayBuffer> {
  const name = typeof algorithm === 'string' ? algorithm : algorithm.name;
  if (name.toUpperCase() !== 'SHA-256') throw new Error('지원하지 않는 인증 요청이에요. 앱을 다시 시작해 주세요.');
  return digest(CryptoDigestAlgorithm.SHA256, data);
}

// Supabase's native PKCE flow needs WebCrypto random values and a SHA-256 digest.
// Delegate these to Expo's native APIs so the SDK can use S256 on Android/iOS.
export function installAuthCrypto(): void {
  if (Platform.OS === 'web') return;
  if (!globalThis.crypto) {
    Object.defineProperty(globalThis, 'crypto', {
      configurable: true,
      writable: true,
      value: { getRandomValues, randomUUID, subtle: { digest: digestSha256 } },
    });
    return;
  }
  if (typeof globalThis.crypto.getRandomValues !== 'function') {
    Object.defineProperty(globalThis.crypto, 'getRandomValues', { configurable: true, value: getRandomValues });
  }
  if (typeof globalThis.crypto.randomUUID !== 'function') {
    Object.defineProperty(globalThis.crypto, 'randomUUID', { configurable: true, value: randomUUID });
  }
  if (!globalThis.crypto.subtle) {
    Object.defineProperty(globalThis.crypto, 'subtle', { configurable: true, value: { digest: digestSha256 } });
  } else if (typeof globalThis.crypto.subtle.digest !== 'function') {
    Object.defineProperty(globalThis.crypto.subtle, 'digest', { configurable: true, value: digestSha256 });
  }
}
