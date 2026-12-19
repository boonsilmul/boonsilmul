import type { User } from '@supabase/supabase-js';
import { getSupabaseClient } from '../lib/supabase';

let pendingUser: Promise<User> | null = null;

async function loadOrCreateUser(): Promise<User> {
  const supabase = getSupabaseClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (sessionData.session?.user) return sessionData.session.user;

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  if (!data.user) throw new Error('익명 사용자 정보를 받지 못했습니다.');
  return data.user;
}

export function ensureAnonymousUser(): Promise<User> {
  if (!pendingUser) {
    pendingUser = loadOrCreateUser().finally(() => {
      pendingUser = null;
    });
  }
  return pendingUser;
}
