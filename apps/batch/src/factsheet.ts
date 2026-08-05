// ─────────────────────────────────────────────────────────────────────────
// 배치용 사실 명세서 — server/factsheet의 hourKnown 인지 버전.
//   시각 미상인 사람은 시주(時柱)를 빼고, 오행·십성 분포·합충·신살도
//   시주 기여분을 제거해 3주(년·월·일) 기준으로만 제시한다.
//   (정오 placeholder로 계산된 시주가 사실을 오염시키지 않게 한다.)
// ─────────────────────────────────────────────────────────────────────────

import type { SajuChart, Ohaeng, Sipseong, PillarPosition, Pillar } from '@sajoo/core';

const OHAENG: Ohaeng[] = ['목', '화', '토', '금', '수'];

/** 시각 미상이면 hour 위치를 제외하고 사실을 재구성 */
export function factsheet(c: SajuChart, hourKnown: boolean): string {
  const p = c.pillars;
  const used: PillarPosition[] = hourKnown ? ['year', 'month', 'day', 'hour'] : ['year', 'month', 'day'];

  const pillarLine = (label: string, x: Pillar) =>
    `  ${label}주 ${x.ganji}  천간 ${x.gan}(${x.ganOhaeng}/${x.ganEumyang}, ${x.ganSipseong ?? '일간'})` +
    ` · 지지 ${x.ji}(${x.jiOhaeng}) 지장간[${x.jijanggan.join('')}] · 십이운성 ${x.sibiunseong} · 납음 ${x.napeum}`;

  // 오행 분포 — 사용 기둥의 천간+지지 오행만 집계
  const oh: Record<Ohaeng, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const pos of used) {
    oh[p[pos].ganOhaeng]++;
    oh[p[pos].jiOhaeng]++;
  }
  // 십성 분포 — 사용 기둥의 천간 십성만(일간 제외)
  const sipCount: Partial<Record<Sipseong, number>> = {};
  for (const pos of used) {
    const s = p[pos].ganSipseong;
    if (s) sipCount[s] = (sipCount[s] ?? 0) + 1;
  }
  const sip = Object.entries(sipCount).map(([k, v]) => `${k}${v}`).join(' ') || '없음';

  // 합충/신살 — hour 위치가 끼면 시각 미상 시 제외
  const involvesUsed = (positions: PillarPosition[]) => positions.every((q) => used.includes(q));
  const rels = c.relations.filter((r) => involvesUsed(r.positions));
  const sins = c.sinsal.filter((s) => involvesUsed(s.positions));
  const rel = rels.length
    ? rels.map((r) => `${r.type}(${r.chars.join('')}${r.hwa ? '→' + r.hwa : ''})`).join(', ')
    : '없음';
  const sin = sins.length ? sins.map((s) => s.name).join(', ') : '없음';

  const m = c.measurements;
  const dae = c.daewoon.slice(0, 8).map((d) => `${d.startAge}세 ${d.ganji}(${d.ganSipseong})`).join('  ');

  const lines = [
    `[사주 명식 — 확정된 사실. 재계산·반박 금지]`,
    `일간(나): ${c.ilgan} (${c.ilganOhaeng}/${c.ilganEumyang})  |  월지: ${c.woljji}  |  계절: ${c.season}`,
    hourKnown ? '' : '⚠ 태어난 시각 미상 → 시주(時柱) 제외. 아래 모든 사실은 년·월·일 3주 기준.',
    `사주팔자:`,
    pillarLine('년', p.year),
    pillarLine('월', p.month),
    pillarLine('일', p.day),
    hourKnown ? pillarLine('시', p.hour) : `  시주 ─ (미상)`,
    ``,
    `오행 분포(${used.length}주): 목${oh.목} 화${oh.화} 토${oh.토} 금${oh.금} 수${oh.수}`,
    `십성 분포: ${sip}`,
    `합충형파해: ${rel}`,
    `신살: ${sin}`,
    ``,
    `[측정값 — 격국·용신 판단의 재료. 결론은 토론한다]`,
    `투출: ${m.tuchul.jijanggan.map((j) => `${j.gan}(${j.role}${j.exposed ? '·투출' : ''})`).join(' ')}` +
      ` | 본기 ${m.tuchul.bongi} | 격 후보 ${m.tuchul.candidateGyeok.map((g) => g.sipseong).join(',') || '(투출없음→' + m.tuchul.fallbackGyeok + ')'}`,
    `강약: helping ${m.strength.helping} vs draining ${m.strength.draining} → ratio ${m.strength.ratio} = ${m.strength.band}` +
      `${m.strength.borderline ? ' ⚠경계(=논쟁적)' : ''} | 득령 ${m.strength.deukryeong ? 'O' : 'X'} | 통근 ${m.strength.tonggeun.join(',') || '없음'}`,
    `조후: 온도 ${m.johu.temperature} 습도 ${m.johu.humidity} → ${m.johu.hint}`,
    ``,
    `대운(${c.daewoonDirection})${hourKnown ? '' : ' [시각 미상이라 시작 나이 ±오차 가능]'}: ${dae}`,
  ];
  return lines.filter((l) => l !== '').join('\n');
}

/** 분포만 따로 — 비교 매트릭스용(3주/4주 일관) */
export function ohaengVector(c: SajuChart, hourKnown: boolean): Record<Ohaeng, number> {
  const used: PillarPosition[] = hourKnown ? ['year', 'month', 'day', 'hour'] : ['year', 'month', 'day'];
  const oh: Record<Ohaeng, number> = { 목: 0, 화: 0, 토: 0, 금: 0, 수: 0 };
  for (const pos of used) {
    oh[c.pillars[pos].ganOhaeng]++;
    oh[c.pillars[pos].jiOhaeng]++;
  }
  return oh;
}

export { OHAENG };
