"use client";

// 브라우저용 Supabase 연결 (공개 키만 사용)
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isSupabaseConfigured, publicEnv } from "../env";

let client: SupabaseClient | null = null;

export function getBrowserSupabase(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  client ??= createClient(publicEnv.supabaseUrl, publicEnv.supabaseAnonKey, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: "jejudogam.auth", flowType: "pkce" },
  });
  return client;
}

/** 이미 있는 로그인 표만 돌려줘요. 구경만 할 때는 새 계정을 만들지 않아요. */
export async function getExistingAccessToken(): Promise<string | null> {
  const sb = getBrowserSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  return data.session?.access_token ?? null;
}

/** 로그인 표(토큰)를 받아요. 없으면 익명으로 시작해요. */
export async function getAccessToken(): Promise<string | null> {
  const sb = getBrowserSupabase();
  if (!sb) return null;
  const { data } = await sb.auth.getSession();
  if (data.session) return data.session.access_token;
  const { data: signed, error } = await sb.auth.signInAnonymously();
  if (error) return null;
  return signed.session?.access_token ?? null;
}
