// ─────────────────────────────────────────────────────────────────────────
// 출생지 리졸버 — CSV 자유표기 → 경도/타임존.
//   core의 PLACES(도시 12개)에 없는 표기(포항·안산·광명·고창 등)를 보강한다.
//   경도는 진태양시 보정(분 단위)에만 쓰이며 시청/중심부 근사치(°E)다.
//   매칭은 표기에 키워드가 포함되는지로 판정(부분일치).
// ─────────────────────────────────────────────────────────────────────────

export interface ResolvedPlace {
  longitude: number;
  timezone: string;
  /** 매칭에 사용된 표준 지명 */
  matched: string;
}

interface PlaceEntry {
  /** 표기에서 찾을 키워드(앞쪽이 우선) */
  keys: string[];
  longitude: number;
  timezone: string;
}

// 한국 도시는 모두 Asia/Seoul. 경도는 시청 근사치.
const TABLE: readonly PlaceEntry[] = [
  { keys: ['서울'], longitude: 126.98, timezone: 'Asia/Seoul' },
  { keys: ['대전'], longitude: 127.38, timezone: 'Asia/Seoul' },
  { keys: ['포항'], longitude: 129.36, timezone: 'Asia/Seoul' },
  { keys: ['울산'], longitude: 129.31, timezone: 'Asia/Seoul' },
  { keys: ['부산'], longitude: 129.08, timezone: 'Asia/Seoul' },
  { keys: ['인천'], longitude: 126.71, timezone: 'Asia/Seoul' },
  { keys: ['안산'], longitude: 126.82, timezone: 'Asia/Seoul' },
  { keys: ['광명'], longitude: 126.86, timezone: 'Asia/Seoul' },
  { keys: ['고창'], longitude: 126.70, timezone: 'Asia/Seoul' },
  { keys: ['제주'], longitude: 126.53, timezone: 'Asia/Seoul' },
];

export function resolvePlace(raw: string): ResolvedPlace {
  for (const e of TABLE) {
    const hit = e.keys.find((k) => raw.includes(k));
    if (hit) return { longitude: e.longitude, timezone: e.timezone, matched: hit };
  }
  throw new Error(`출생지 매핑 실패: "${raw}" — places.ts TABLE에 추가하라.`);
}
