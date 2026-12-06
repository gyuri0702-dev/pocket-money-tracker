# pocket-money-tracker

용돈가계부 및 목표 관리 웹앱

개인용 용돈 관리 대시보드입니다. 거래내역·저축 목표·필수지출·예산 등
**개인 데이터는 브라우저(localStorage)에만** 저장되어 내 기기에서만 보입니다.
**방명록만 공용 서버(Supabase)에 저장되어 모든 방문자에게 공유**됩니다.

## 데이터 저장 방식

| 기능 | 저장 위치 | 공유 범위 |
|------|-----------|-----------|
| 거래내역 · 저축 목표 · 필수지출 · 예산 | 브라우저 localStorage | 내 기기에서만 |
| 방명록 (닉네임 + 글) | Supabase (클라우드 DB) | 모든 방문자에게 공유 |

## 방명록 기능 설정

방명록은 Netlify Functions + Supabase로 동작합니다.

### 1. Supabase 테이블 만들기

Supabase 대시보드 → **SQL Editor** → 아래 SQL을 실행합니다.

```sql
create table if not exists guestbook (
  id uuid primary key default gen_random_uuid(),
  nickname text not null,
  message text not null,
  created_at timestamptz not null default now()
);

alter table guestbook enable row level security;

-- 공개 방명록: 누구나 읽기/쓰기 허용 (삭제는 허용하지 않음)
create policy "guestbook_select_all" on guestbook for select using (true);
create policy "guestbook_insert_all" on guestbook for insert with check (true);
```

### 2. 환경변수 설정

Supabase 대시보드 → **Project Settings → API** 에서 값을 복사합니다.

- **Project URL** → `SUPABASE_URL`
- **Project API keys → anon public** → `SUPABASE_ANON_KEY`

**로컬 개발:** `.env.example`을 복사해 `.env`로 만들고 위 두 값을 채웁니다.
`.env`는 `.gitignore`에 등록되어 GitHub에 올라가지 않습니다.

**배포(Netlify):** Site settings → Environment variables 에 동일한 두 값을 등록합니다.

### 3. 실행

```bash
npm install          # 최초 1회
npm run dev          # netlify dev (방명록 API까지 로컬 실행)
```

> `netlify dev`는 Netlify CLI가 필요합니다. 없다면: `npm i -g netlify-cli`
>
> 디자인(UI)만 확인할 때는 아무 정적 서버로 `index.html`을 열어도 됩니다.
> 단, 그 경우 방명록 API(`/api`)가 없어 방명록 목록은 "연결 실패" 안내가 표시됩니다.
