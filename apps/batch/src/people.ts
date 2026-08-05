// ─────────────────────────────────────────────────────────────────────────
// 대상자 입력 인터페이스 — 원자료는 저장소에 두지 않는다.
//   이름·생년월일시·출생지는 개인정보라 커밋 대상이 아니다. 런타임에 로스터
//   파일을 읽어 들인다.
//   경로 우선순위: 환경변수 SAJOO_ROSTER > apps/batch/data/roster.json
//   형식: apps/batch/data/roster.example.json 참고(그대로 복사해 채우면 된다).
// ─────────────────────────────────────────────────────────────────────────

import { readFileSync } from 'node:fs';
import type { Gender } from '@sajoo/core';

export interface PersonInput {
  /** 안정 식별자 — 출력 파일명·리포트 상호참조에 쓰인다 (예: p01) */
  id: string;
  /** 표시 이름. 실명 대신 가명·이니셜을 써도 계산은 동일하다 */
  name: string;
  gender: Gender;
  year: number;
  month: number;
  day: number;
  /** 24시간제 [시, 분]. 미상이면 null → 시주(時柱) 제외하고 3주로만 분석 */
  time: [number, number] | null;
  /** 출생지 자유표기. places.ts가 경도·타임존으로 해석한다 */
  placeRaw: string;
}

const DEFAULT_ROSTER = new URL('../data/roster.json', import.meta.url);

/** 로스터 파일 경로(환경변수 우선). 진단 메시지에도 쓴다. */
export function rosterPath(): string {
  return process.env.SAJOO_ROSTER ?? DEFAULT_ROSTER.pathname;
}

/**
 * 대상자 목록을 읽어 검증한다. 실데이터는 gitignore 대상이므로 저장소에는 없다.
 * 파일이 없거나 형식이 어긋나면 무엇을 고쳐야 하는지 알려주고 중단한다.
 */
export function loadPeople(): readonly PersonInput[] {
  const path = rosterPath();
  let raw: string;
  try {
    raw = readFileSync(path, 'utf8');
  } catch {
    throw new Error(
      `로스터 파일이 없다: ${path}\n` +
        `  apps/batch/data/roster.example.json 을 roster.json 으로 복사해 채워라.\n` +
        `  (다른 경로를 쓰려면 SAJOO_ROSTER 환경변수로 지정)`,
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch (e) {
    throw new Error(`로스터 JSON 파싱 실패: ${path} — ${(e as Error).message}`);
  }
  if (!Array.isArray(parsed)) throw new Error(`로스터는 배열이어야 한다: ${path}`);

  const people = parsed.map((entry, i) => validate(entry, i, path));
  const dupes = people.map((p) => p.id).filter((id, i, all) => all.indexOf(id) !== i);
  if (dupes.length) throw new Error(`로스터 id 중복: ${[...new Set(dupes)].join(', ')}`);
  if (!people.length) throw new Error(`로스터가 비어 있다: ${path}`);
  return people;
}

function validate(entry: unknown, i: number, path: string): PersonInput {
  const at = `${path}[${i}]`;
  if (typeof entry !== 'object' || entry === null) throw new Error(`${at}: 객체가 아니다`);
  const e = entry as Record<string, unknown>;

  const str = (k: string): string => {
    const v = e[k];
    if (typeof v !== 'string' || !v.trim()) throw new Error(`${at}.${k}: 비어 있지 않은 문자열이어야 한다`);
    return v;
  };
  const int = (k: string, lo: number, hi: number): number => {
    const v = e[k];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < lo || v > hi) {
      throw new Error(`${at}.${k}: ${lo}~${hi} 정수여야 한다 (받은 값: ${JSON.stringify(v)})`);
    }
    return v;
  };

  if (e.gender !== 'male' && e.gender !== 'female') {
    throw new Error(`${at}.gender: 'male' 또는 'female' 이어야 한다 (받은 값: ${JSON.stringify(e.gender)})`);
  }

  let time: [number, number] | null = null;
  if (e.time !== null && e.time !== undefined) {
    const t = e.time;
    if (!Array.isArray(t) || t.length !== 2) throw new Error(`${at}.time: [시, 분] 배열이거나 null이어야 한다`);
    const [h, m] = t as unknown[];
    const ok = (v: unknown, hi: number) => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= hi;
    if (!ok(h, 23) || !ok(m, 59)) throw new Error(`${at}.time: 시 0~23, 분 0~59 정수여야 한다`);
    time = [h as number, m as number];
  }

  return {
    id: str('id'),
    name: str('name'),
    gender: e.gender as Gender,
    year: int('year', 1900, 2100),
    month: int('month', 1, 12),
    day: int('day', 1, 31),
    time,
    placeRaw: str('placeRaw'),
  };
}
