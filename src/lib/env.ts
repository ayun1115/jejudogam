// 환경변수를 읽는 곳. 값은 .env.local(내 컴퓨터)과 Vercel 설정에만 넣어요.
// 여기에는 "이름"만 있어요. 실제 키 값을 코드에 쓰지 마세요.

/** 데모 위치 모드 스위치를 보여줄지 (기본: 보여줌) */
export function isDemoModeAllowed(): boolean {
  return process.env.DEMO_MODE_ALLOWED !== "false";
}

/** 브라우저에서도 써도 되는 공개 값 */
export const publicEnv = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  kakaoMapKey: process.env.NEXT_PUBLIC_KAKAO_MAP_KEY ?? "",
};

export function isSupabaseConfigured(): boolean {
  return Boolean(publicEnv.supabaseUrl && publicEnv.supabaseAnonKey);
}
