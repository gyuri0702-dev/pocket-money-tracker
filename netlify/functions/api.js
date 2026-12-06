// netlify/functions/api.js
// ─────────────────────────────────────────────
// 공개 방명록(guestbook) API
//
//   GET  /api?resource=guestbook&action=list   → 방명록 목록(최신순)
//   POST /api?resource=guestbook&action=add     → 방명록 등록 { nickname, message }
//
// 방명록만 공용 DB(Supabase)에 저장/공유됩니다.
// 거래·목표·필수지출·예산 등 개인 데이터는 프런트의 localStorage에만 저장되며
// 이 API를 사용하지 않습니다.
// ─────────────────────────────────────────────
const { getSupabaseClient, preflight, ok, err } = require('./_supabase');

const TABLE = 'guestbook';
const MAX_NICKNAME = 20;
const MAX_MESSAGE = 500;
const LIST_LIMIT = 200;

exports.handler = async (event) => {
  if (event.httpMethod === 'OPTIONS') return preflight();

  const params = event.queryStringParameters || {};
  const resource = params.resource;
  const action = params.action;

  if (resource !== 'guestbook') {
    return err(400, "resource 값이 올바르지 않습니다. 허용값: guestbook");
  }
  if (!action) {
    return err(400, 'action 파라미터가 필요합니다. 허용값: list | add');
  }

  let supabase;
  try {
    supabase = getSupabaseClient();
  } catch (e) {
    return err(500, e.message);
  }

  try {
    switch (action) {
      case 'list':
        return await handleList(supabase);
      case 'add':
        return await handleAdd(supabase, event);
      default:
        return err(400, `알 수 없는 action: ${action}. 허용값: list | add`);
    }
  } catch (e) {
    console.error(`[api] guestbook/${action} 오류:`, e);
    return err(500, '서버 내부 오류가 발생했습니다.');
  }
};

// 방명록 목록 조회 (최신순)
async function handleList(supabase) {
  const { data, error } = await supabase
    .from(TABLE)
    .select('id, nickname, message, created_at')
    .order('created_at', { ascending: false })
    .limit(LIST_LIMIT);

  if (error) return err(500, error.message);
  return ok(data || []);
}

// 방명록 등록
async function handleAdd(supabase, event) {
  if (event.httpMethod !== 'POST') {
    return err(405, 'POST 요청만 허용됩니다.');
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return err(400, '요청 본문이 올바른 JSON이 아닙니다.');
  }

  const nickname = typeof body.nickname === 'string' ? body.nickname.trim() : '';
  const message = typeof body.message === 'string' ? body.message.trim() : '';

  if (!nickname) return err(400, '닉네임을 입력해 주세요.');
  if (nickname.length > MAX_NICKNAME) {
    return err(400, `닉네임은 ${MAX_NICKNAME}자 이내로 입력해 주세요.`);
  }
  if (!message) return err(400, '방명록 내용을 입력해 주세요.');
  if (message.length > MAX_MESSAGE) {
    return err(400, `방명록은 ${MAX_MESSAGE}자 이내로 입력해 주세요.`);
  }

  const { data, error } = await supabase
    .from(TABLE)
    .insert({ nickname, message })
    .select('id, nickname, message, created_at')
    .single();

  if (error) return err(500, error.message);
  return ok(data);
}
