// netlify/functions/_supabase.js
// ─────────────────────────────────────────────
// 공개 방명록(guestbook) 전용 Supabase 클라이언트 헬퍼
//
// 방명록은 "누구나 닉네임과 글을 남기고, 모두가 볼 수 있는" 공개 게시판입니다.
// 로그인/토큰이 필요 없으므로 anon(public) 키만 사용합니다.
//
// 보안 메모:
// - SUPABASE_URL / SUPABASE_ANON_KEY 는 서버(Netlify Functions) 환경변수로만 읽습니다.
//   프런트엔드(index.html)에는 절대 노출되지 않습니다.
// - anon 키는 공개되어도 되는 키이며, 실제 접근 제어는 Supabase의 RLS 정책으로 합니다.
//   (guestbook 테이블: 전체 읽기 / 전체 쓰기 허용, 삭제 정책 없음)
// ─────────────────────────────────────────────
const { createClient } = require('@supabase/supabase-js');

let cached = null;

/**
 * 공개 방명록용 Supabase 클라이언트를 반환합니다.
 * 한 번 생성한 클라이언트를 재사용합니다(함수 콜드스타트 간 효율).
 *
 * @returns {import('@supabase/supabase-js').SupabaseClient}
 */
function getSupabaseClient() {
  if (cached) return cached;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error('환경변수 SUPABASE_URL 또는 SUPABASE_ANON_KEY가 설정되지 않았습니다.');
  }

  cached = createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
  return cached;
}

/**
 * CORS 및 공통 응답 헤더
 */
const HEADERS = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};

/** OPTIONS 프리플라이트 응답 */
function preflight() {
  return { statusCode: 204, headers: HEADERS, body: '' };
}

/** 성공 응답 */
function ok(data) {
  return { statusCode: 200, headers: HEADERS, body: JSON.stringify(data) };
}

/** 오류 응답 */
function err(statusCode, message) {
  return { statusCode, headers: HEADERS, body: JSON.stringify({ error: message }) };
}

module.exports = { getSupabaseClient, preflight, ok, err, HEADERS };
