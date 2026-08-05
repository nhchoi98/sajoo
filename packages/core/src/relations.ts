// ─────────────────────────────────────────────────────────────────────────
// 합·충·형·파·해 탐지 (myeongri-rules/references/hapchung.md 근거)
// 원국 4기둥의 천간·지지에서 관계의 "존재"만 결정론적으로 산출.
// 해소(탐합망충)·우선순위는 해석(토론) 영역이라 여기 없다.
// ─────────────────────────────────────────────────────────────────────────

import type { PillarPosition, Relation, Ohaeng } from './types';

const POS: readonly PillarPosition[] = ['year', 'month', 'day', 'hour'];

// 천간합/충
const CHEONGAN_HAP: ReadonlyArray<readonly [string, string, Ohaeng]> = [
  ['갑', '기', '토'], ['을', '경', '금'], ['병', '신', '수'], ['정', '임', '목'], ['무', '계', '화'],
];
const CHEONGAN_CHUNG: ReadonlyArray<readonly [string, string]> = [
  ['갑', '경'], ['을', '신'], ['병', '임'], ['정', '계'],
];

// 지지 육합 (오미합은 화/불화 관법차)
const YUKHAP: ReadonlyArray<readonly [string, string, Ohaeng]> = [
  ['자', '축', '토'], ['인', '해', '목'], ['묘', '술', '화'],
  ['진', '유', '금'], ['사', '신', '수'], ['오', '미', '화'],
];
const SAMHAP: ReadonlyArray<{ set: readonly [string, string, string]; wang: string; hwa: Ohaeng }> = [
  { set: ['신', '자', '진'], wang: '자', hwa: '수' },
  { set: ['인', '오', '술'], wang: '오', hwa: '화' },
  { set: ['사', '유', '축'], wang: '유', hwa: '금' },
  { set: ['해', '묘', '미'], wang: '묘', hwa: '목' },
];
const BANGHAP: ReadonlyArray<{ set: readonly [string, string, string]; hwa: Ohaeng }> = [
  { set: ['인', '묘', '진'], hwa: '목' }, { set: ['사', '오', '미'], hwa: '화' },
  { set: ['신', '유', '술'], hwa: '금' }, { set: ['해', '자', '축'], hwa: '수' },
];
const JIJI_CHUNG: ReadonlyArray<readonly [string, string]> = [
  ['자', '오'], ['축', '미'], ['인', '신'], ['묘', '유'], ['진', '술'], ['사', '해'],
];
const SAMHYEONG: ReadonlyArray<{ set: readonly [string, string, string]; note: string }> = [
  { set: ['인', '사', '신'], note: '무은지형' }, { set: ['축', '술', '미'], note: '지세지형' },
];
const SANGHYEONG: ReadonlyArray<readonly [string, string]> = [['자', '묘']]; // 무례지형
const JAHYEONG: readonly string[] = ['진', '오', '유', '해'];
const PA: ReadonlyArray<readonly [string, string]> = [
  ['자', '유'], ['오', '묘'], ['신', '사'], ['인', '해'], ['진', '축'], ['술', '미'],
];
const HAE: ReadonlyArray<readonly [string, string]> = [
  ['자', '미'], ['축', '오'], ['인', '사'], ['묘', '진'], ['신', '해'], ['유', '술'],
];

const isPair = (a: string, b: string, x: string, y: string) => (a === x && b === y) || (a === y && b === x);

/** 4기둥의 천간·지지 → 합충형파해 관계 목록 */
export function analyzeRelations(
  gans: Record<PillarPosition, string>,
  jis: Record<PillarPosition, string>,
): Relation[] {
  const out: Relation[] = [];

  const pairs: Array<[PillarPosition, PillarPosition]> = [];
  for (let i = 0; i < POS.length; i++)
    for (let j = i + 1; j < POS.length; j++) pairs.push([POS[i]!, POS[j]!]);

  // 천간 pairwise
  for (const [p, q] of pairs) {
    const a = gans[p], b = gans[q];
    for (const [x, y, hwa] of CHEONGAN_HAP)
      if (isPair(a, b, x, y)) out.push({ type: '천간합', positions: [p, q], chars: [a, b], hwa });
    for (const [x, y] of CHEONGAN_CHUNG)
      if (isPair(a, b, x, y)) out.push({ type: '천간충', positions: [p, q], chars: [a, b] });
  }

  // 지지 pairwise
  for (const [p, q] of pairs) {
    const a = jis[p], b = jis[q];
    for (const [x, y, hwa] of YUKHAP)
      if (isPair(a, b, x, y))
        out.push({ type: '육합', positions: [p, q], chars: [a, b], hwa, ...(x === '오' ? { note: '🔶 합이불화 관법 있음' } : {}) });
    for (const [x, y] of JIJI_CHUNG)
      if (isPair(a, b, x, y)) out.push({ type: '지지충', positions: [p, q], chars: [a, b] });
    for (const [x, y] of SANGHYEONG)
      if (isPair(a, b, x, y)) out.push({ type: '상형', positions: [p, q], chars: [a, b], note: '무례지형' });
    for (const [x, y] of PA)
      if (isPair(a, b, x, y)) out.push({ type: '파', positions: [p, q], chars: [a, b] });
    for (const [x, y] of HAE)
      if (isPair(a, b, x, y)) out.push({ type: '해', positions: [p, q], chars: [a, b] });
    if (a === b && JAHYEONG.includes(a))
      out.push({ type: '자형', positions: [p, q], chars: [a, b], note: '자형' });
  }

  // 반합 (왕지 포함 2자, 단 완전 삼합이 아닐 때만)
  const allJi = POS.map((p) => jis[p]);
  for (const [p, q] of pairs) {
    const a = jis[p], b = jis[q];
    for (const { set, wang, hwa } of SAMHAP) {
      if (a !== b && set.includes(a) && set.includes(b) && (a === wang || b === wang)) {
        const third = set.find((s) => s !== a && s !== b)!;
        if (!allJi.includes(third)) out.push({ type: '반합', positions: [p, q], chars: [a, b], hwa });
      }
    }
  }

  // 지지 triples (삼합/방합/삼형)
  for (let i = 0; i < 4; i++)
    for (let j = i + 1; j < 4; j++)
      for (let k = j + 1; k < 4; k++) {
        const ps: [PillarPosition, PillarPosition, PillarPosition] = [POS[i]!, POS[j]!, POS[k]!];
        const cs = ps.map((p) => jis[p]);
        for (const { set, hwa } of SAMHAP)
          if (set.every((s) => cs.includes(s))) out.push({ type: '삼합', positions: ps, chars: cs, hwa });
        for (const { set, hwa } of BANGHAP)
          if (set.every((s) => cs.includes(s))) out.push({ type: '방합', positions: ps, chars: cs, hwa });
        for (const { set, note } of SAMHYEONG)
          if (set.every((s) => cs.includes(s))) out.push({ type: '삼형', positions: ps, chars: cs, note });
      }

  return out;
}
