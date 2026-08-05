// ─────────────────────────────────────────────────────────────────────────
// 신살(神煞) 탐지 (myeongri-rules/references/sinsal.md 근거)
// 산출 공식은 결정론. 보조 도구이며 경중·해석은 토론/해석 레이어 몫.
// 삼합 기반(도화·역마·화개)은 년지·일지 둘 다로 산출(현대 실관 반영).
// ─────────────────────────────────────────────────────────────────────────

import type { PillarPosition, Sinsal } from './types';

const POS: readonly PillarPosition[] = ['year', 'month', 'day', 'hour'];

// 삼합 그룹별 도화/역마/화개 대상 지지
const SAMHAP_SINSAL: Record<string, { dohwa: string; yeokma: string; hwagae: string }> = (() => {
  const groups: Array<{ members: string[]; t: { dohwa: string; yeokma: string; hwagae: string } }> = [
    { members: ['신', '자', '진'], t: { dohwa: '유', yeokma: '인', hwagae: '진' } },
    { members: ['인', '오', '술'], t: { dohwa: '묘', yeokma: '신', hwagae: '술' } },
    { members: ['사', '유', '축'], t: { dohwa: '오', yeokma: '해', hwagae: '축' } },
    { members: ['해', '묘', '미'], t: { dohwa: '자', yeokma: '사', hwagae: '미' } },
  ];
  const map: Record<string, { dohwa: string; yeokma: string; hwagae: string }> = {};
  for (const g of groups) for (const m of g.members) map[m] = g.t;
  return map;
})();

// 천을귀인 (일간 → 지지들)
const CHEONEUL: Record<string, string[]> = {
  갑: ['축', '미'], 무: ['축', '미'], 경: ['축', '미'],
  을: ['자', '신'], 기: ['자', '신'],
  병: ['해', '유'], 정: ['해', '유'],
  임: ['사', '묘'], 계: ['사', '묘'],
  신: ['오', '인'],
};
// 문창귀인 (일간 → 지지)
const MUNCHANG: Record<string, string> = {
  갑: '사', 을: '오', 병: '신', 정: '유', 무: '신', 기: '유', 경: '해', 신: '자', 임: '인', 계: '묘',
};
// 양인 (양간 → 제왕지)
const YANGIN: Record<string, string> = { 갑: '묘', 병: '오', 무: '오', 경: '유', 임: '자' };

// 일주 기반
const GWAEGANG = new Set(['경진', '경술', '임진', '무술']);
const BAEKHO = new Set(['갑진', '을미', '병술', '정축', '무진', '임술', '계축']);

// 지지 쌍 관계
const WONJIN: ReadonlyArray<readonly [string, string]> = [
  ['자', '미'], ['축', '오'], ['인', '유'], ['묘', '신'], ['진', '해'], ['사', '술'],
];
const GWIMUN: ReadonlyArray<readonly [string, string]> = [
  ['자', '유'], ['축', '오'], ['인', '미'], ['묘', '신'], ['진', '해'], ['사', '술'],
];

function posOfBranch(jis: Record<PillarPosition, string>, target: string): PillarPosition[] {
  return POS.filter((p) => jis[p] === target);
}

/** 4기둥의 천간·지지 → 신살 목록 */
export function analyzeSinsal(
  gans: Record<PillarPosition, string>,
  jis: Record<PillarPosition, string>,
): Sinsal[] {
  const out: Sinsal[] = [];
  const ilgan = gans.day;

  // ── 삼합 기반: 도화·역마·화개 (년지·일지 기준, 동일 결과는 병합) ──
  const bases: Array<[string, string]> = [['년지', jis.year], ['일지', jis.day]];
  const seen = new Map<string, Set<string>>(); // key: name|positions → basis labels
  for (const [label, baseJi] of bases) {
    const t = SAMHAP_SINSAL[baseJi];
    if (!t) continue;
    for (const [name, target] of [['도화살', t.dohwa], ['역마살', t.yeokma], ['화개살', t.hwagae]] as const) {
      const ps = posOfBranch(jis, target);
      if (!ps.length) continue;
      const key = `${name}|${ps.join(',')}`;
      if (!seen.has(key)) seen.set(key, new Set());
      seen.get(key)!.add(label);
    }
  }
  for (const [key, labels] of seen) {
    const [name, posStr] = key.split('|');
    out.push({
      name: name!,
      positions: posStr!.split(',') as PillarPosition[],
      basis: `삼합(${[...labels].join('·')}) 기준`,
    });
  }

  // ── 일간 기반: 천을귀인·문창귀인·양인 ──
  for (const target of CHEONEUL[ilgan] ?? []) {
    const ps = posOfBranch(jis, target);
    if (ps.length) out.push({ name: '천을귀인', positions: ps, basis: `일간(${ilgan}) 기준` });
  }
  const munchang = MUNCHANG[ilgan];
  if (munchang) {
    const ps = posOfBranch(jis, munchang);
    if (ps.length) out.push({ name: '문창귀인', positions: ps, basis: `일간(${ilgan}) 기준` });
  }
  const yangin = YANGIN[ilgan];
  if (yangin) {
    const ps = posOfBranch(jis, yangin);
    if (ps.length) out.push({ name: '양인살', positions: ps, basis: `일간(${ilgan}) 기준` });
  }

  // ── 일주 기반: 괴강·백호 ──
  const ilju = gans.day + jis.day;
  if (GWAEGANG.has(ilju)) out.push({ name: '괴강살', positions: ['day'], basis: '일주 기준' });
  // 백호는 어느 기둥이든 해당 간지면 성립
  for (const p of POS) {
    if (BAEKHO.has(gans[p] + jis[p])) out.push({ name: '백호살', positions: [p], basis: '간지 기준' });
  }

  // ── 지지 쌍: 원진·귀문 ──
  const pairs: Array<[PillarPosition, PillarPosition]> = [];
  for (let i = 0; i < POS.length; i++)
    for (let j = i + 1; j < POS.length; j++) pairs.push([POS[i]!, POS[j]!]);
  for (const [p, q] of pairs) {
    const a = jis[p], b = jis[q];
    const match = (tbl: ReadonlyArray<readonly [string, string]>) =>
      tbl.some(([x, y]) => (a === x && b === y) || (a === y && b === x));
    if (match(WONJIN)) out.push({ name: '원진살', positions: [p, q], basis: '지지 관계' });
    if (match(GWIMUN)) out.push({ name: '귀문관살', positions: [p, q], basis: '지지 관계' });
  }

  return out;
}
