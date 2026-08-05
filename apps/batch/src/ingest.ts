// ─────────────────────────────────────────────────────────────────────────
// 인입·계산 — 로스터 원자료 → 결정론적 명식(+세운·월운) 번들.
//   입력: apps/batch/data/roster.json (SAJOO_ROSTER 로 경로 변경 가능)
//   출력: out/charts.json (전원 구조화) + out/facts/<id>.txt (해석용 명세서)
//         SAJOO_OUT 으로 출력 디렉터리를 바꿀 수 있다(단건 조회 시 배치 결과 보호).
//   실행: npx tsx apps/batch/src/ingest.ts
//   기준 시점: 기본값 오늘. SAJOO_YEAR / SAJOO_MONTH 로 고정할 수 있다.
// ─────────────────────────────────────────────────────────────────────────

import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { computeChart, seunOf, wolunOf, type ChartInput, type SajuChart } from '@sajoo/core';
import { loadPeople, rosterPath, type PersonInput } from './people';
import { resolvePlace } from './places';
import { factsheet } from './factsheet';

/** 분석 기준 시점 — 이 달부터 연말까지의 흐름을 뽑는다. */
export function referencePoint(): { year: number; month: number } {
  const now = new Date();
  const year = Number(process.env.SAJOO_YEAR ?? now.getFullYear());
  const month = Number(process.env.SAJOO_MONTH ?? now.getMonth() + 1);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 1 || month > 12) {
    throw new Error(`기준 시점이 올바르지 않다: SAJOO_YEAR=${year} SAJOO_MONTH=${month}`);
  }
  return { year, month };
}

export interface PersonChart {
  person: PersonInput;
  hourKnown: boolean;
  place: { longitude: number; timezone: string; matched: string };
  chart: SajuChart;
  /** 올해 세운 + 기준월~연말 월운 시계열 */
  luck: {
    sewoon: ReturnType<typeof seunOf>;
    /** 기준월 */
    thisMonth: ReturnType<typeof wolunOf>;
    /** 다음달 (12월이면 이듬해 1월) */
    nextMonth: ReturnType<typeof wolunOf>;
    /** 기준월~12월 흐름 */
    rest: Array<ReturnType<typeof wolunOf>>;
  };
  facts: string;
}

export function buildAll(now = referencePoint()): PersonChart[] {
  const months = Array.from({ length: 12 - now.month + 1 }, (_, i) => now.month + i);
  const next = now.month === 12 ? { year: now.year + 1, month: 1 } : { year: now.year, month: now.month + 1 };

  return loadPeople().map((person) => {
    const hourKnown = person.time !== null;
    const [h, min] = person.time ?? [12, 0]; // 미상은 정오 placeholder(일주 안정)
    const place = resolvePlace(person.placeRaw);

    const input: ChartInput = {
      year: person.year,
      month: person.month,
      day: person.day,
      hour: h,
      minute: min,
      gender: person.gender,
      calendar: 'solar',
      longitude: place.longitude,
      timezone: place.timezone,
    };
    const chart = computeChart(input);
    const luck = {
      sewoon: seunOf(chart.ilgan, now.year),
      thisMonth: wolunOf(chart.ilgan, now.year, now.month),
      nextMonth: wolunOf(chart.ilgan, next.year, next.month),
      rest: months.map((mo) => wolunOf(chart.ilgan, now.year, mo)),
    };
    const facts = factsheet(chart, hourKnown);
    return { person, hourKnown, place, chart, luck, facts };
  });
}

function main() {
  const now = referencePoint();
  const all = buildAll(now);
  const base = process.env.SAJOO_OUT ?? fileURLToPath(new URL('../../../out/', import.meta.url));
  const outDir = base.endsWith('/') ? base : base + '/';
  const factsDir = outDir + 'facts/';
  mkdirSync(factsDir, { recursive: true });

  writeFileSync(outDir + 'charts.json', JSON.stringify(all, null, 2));
  for (const pc of all) {
    const restLine = pc.luck.rest.map((w) => `${w.month}월 ${w.ganji}(${w.ganSipseong}/${w.jiSipseong})`).join('  ');
    const luckLine =
      `\n[운세 — ${now.year}-${String(now.month).padStart(2, '0')} 기준]\n` +
      `세운(올해) ${pc.luck.sewoon.ganji}(천간 ${pc.luck.sewoon.ganSipseong}/지지 ${pc.luck.sewoon.jiSipseong})\n` +
      `남은 월운 흐름: ${restLine}`;
    writeFileSync(factsDir + pc.person.id + '.txt', `# ${pc.person.name} (${pc.person.gender === 'male' ? '남' : '여'})\n` + pc.facts + luckLine + '\n');
  }

  // 콘솔 요약표
  console.log(`\n로스터: ${rosterPath()}`);
  console.log(`총 ${all.length}명 계산 완료. (시각 미상 ${all.filter((a) => !a.hourKnown).length}명)\n`);
  console.log('id   이름     성별 시각  팔자(년 월 일 시)            일간 강약    격후보         기준월 월운');
  for (const a of all) {
    const p = a.chart.pillars;
    const palja = [p.year, p.month, p.day].map((x) => x.ganji).join(' ') + (a.hourKnown ? ' ' + p.hour.ganji : ' ──');
    const gyeok = a.chart.measurements.tuchul.candidateGyeok.map((g) => g.sipseong).join(',') || '본기' + a.chart.measurements.tuchul.fallbackGyeok;
    const band = a.chart.measurements.strength.band + (a.chart.measurements.strength.borderline ? '*' : '');
    console.log(
      `${a.person.id} ${a.person.name.padEnd(4)} ${a.person.gender === 'male' ? '남' : '여'}   ${a.hourKnown ? '있음' : '미상'}  ${palja.padEnd(24)} ${a.chart.ilgan}    ${band.padEnd(6)} ${gyeok.padEnd(12)} ${a.luck.thisMonth.ganji}(${a.luck.thisMonth.ganSipseong})`,
    );
  }
  console.log(`\n→ ${outDir}charts.json, ${outDir}facts/*.txt 생성됨`);
}

main();
