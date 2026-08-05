// ─────────────────────────────────────────────────────────────────────────
// Layer 1 — 계산 엔진
// 입력(생년월일시) → 검증된 lunar-typescript로 八字 산출 → 한글 정규화 →
// 오행/십성 분포·대운까지 채운 SajuChart 반환.
// 규칙 기반·결정론적. 해석(Layer 2) 없음.
// ─────────────────────────────────────────────────────────────────────────

import { Solar, Lunar } from 'lunar-typescript';
import type {
  ChartInput, SajuChart, Pillar, PillarPosition, Daewoon,
  Cheongan, Ohaeng, Sipseong, DaewoonDirection,
} from './types';
import {
  CHEONGAN_OHAENG, CHEONGAN_EUMYANG, JIJI_OHAENG, JIJI_EUMYANG,
  JIJANGGAN, JIJI_SEASON, ALL_OHAENG, ALL_SIPSEONG,
} from './constants';
import { gan, ji, napeum, sibiunseong } from './hanja';
import { sipseongOf } from './sipseong';
import { analyzeRelations } from './relations';
import { analyzeSinsal } from './sinsal';
import { analyzeMeasurements } from './measure';
import { solarCorrectionMinutes, applyCorrection } from './truesolar';

/** 입력을 보정된 양력 시각으로 정규화 (음력→양력 변환 + 진태양시 보정) */
function normalizeToSolar(input: ChartInput): {
  effective: { year: number; month: number; day: number; hour: number; minute: number };
  correction: number;
} {
  // 1) 음력이면 먼저 양력 시각으로
  let y = input.year, mo = input.month, d = input.day;
  const h = input.hour, mi = input.minute;
  if (input.calendar === 'lunar') {
    const lunarMonth = input.isLeapMonth ? -Math.abs(input.month) : input.month;
    const l = Lunar.fromYmdHms(input.year, lunarMonth, input.day, input.hour, input.minute, 0);
    const s = l.getSolar();
    y = s.getYear(); mo = s.getMonth(); d = s.getDay();
  }
  // 2) 진태양시 보정 (양력 기준 시각에 적용)
  const correction = solarCorrectionMinutes(y, mo, d, h, mi, {
    longitude: input.longitude,
    timezone: input.timezone,
    standardMeridian: input.standardMeridian,
    useEquationOfTime: input.useEquationOfTime ?? true,
    enabled: input.trueSolarTime ?? true,
  });
  const effective = applyCorrection(y, mo, d, h, mi, correction);
  return { effective, correction };
}

function buildPillar(
  position: PillarPosition,
  ganHanja: string,
  jiHanja: string,
  hideGanHanja: string[],
  diShiHanja: string,
  napeumHanja: string,
  ilgan: Cheongan,
  isDayPillar: boolean,
): Pillar {
  const g = gan(ganHanja);
  const j = ji(jiHanja);
  const jijanggan = hideGanHanja.map(gan);
  return {
    position,
    gan: g,
    ji: j,
    ganji: g + j,
    ganOhaeng: CHEONGAN_OHAENG[g],
    ganEumyang: CHEONGAN_EUMYANG[g],
    jiOhaeng: JIJI_OHAENG[j],
    jiEumyang: JIJI_EUMYANG[j],
    jijanggan,
    ganSipseong: isDayPillar ? null : sipseongOf(ilgan, g),
    jiSipseong: jijanggan.map((c) => sipseongOf(ilgan, c)),
    sibiunseong: sibiunseong(diShiHanja),
    napeum: napeum(napeumHanja),
  };
}

function daewoonDirection(yearGan: Cheongan, gender: ChartInput['gender']): DaewoonDirection {
  const yangYear = CHEONGAN_EUMYANG[yearGan] === '양';
  const male = gender === 'male';
  const forward = (yangYear && male) || (!yangYear && !male);
  return forward ? '순행' : '역행';
}

/** 메인 진입점: 생년월일시 → 완성된 원국 */
export function computeChart(input: ChartInput): SajuChart {
  const { effective, correction } = normalizeToSolar(input);

  const solar = Solar.fromYmdHms(effective.year, effective.month, effective.day, effective.hour, effective.minute, 0);
  const lunar = solar.getLunar();
  const ec = lunar.getEightChar();

  const ilgan = gan(ec.getDayGan());

  const pillars: Record<PillarPosition, Pillar> = {
    year: buildPillar('year', ec.getYearGan(), ec.getYearZhi(), ec.getYearHideGan(), ec.getYearDiShi(), ec.getYearNaYin(), ilgan, false),
    month: buildPillar('month', ec.getMonthGan(), ec.getMonthZhi(), ec.getMonthHideGan(), ec.getMonthDiShi(), ec.getMonthNaYin(), ilgan, false),
    day: buildPillar('day', ec.getDayGan(), ec.getDayZhi(), ec.getDayHideGan(), ec.getDayDiShi(), ec.getDayNaYin(), ilgan, true),
    hour: buildPillar('hour', ec.getTimeGan(), ec.getTimeZhi(), ec.getTimeHideGan(), ec.getTimeDiShi(), ec.getTimeNaYin(), ilgan, false),
  };

  // 오행 분포 (기본 8자: 천간4 + 지지4)
  const ohaengCount = Object.fromEntries(ALL_OHAENG.map((o) => [o, 0])) as Record<Ohaeng, number>;
  for (const p of Object.values(pillars)) {
    ohaengCount[p.ganOhaeng] += 1;
    ohaengCount[p.jiOhaeng] += 1;
  }

  // 십성 분포 (천간 3[일간 제외] + 지지 본기 4)
  const sipseongCount = Object.fromEntries(ALL_SIPSEONG.map((s) => [s, 0])) as Record<Sipseong, number>;
  for (const p of Object.values(pillars)) {
    if (p.ganSipseong) sipseongCount[p.ganSipseong] += 1;
    const bongi = p.jijanggan[p.jijanggan.length - 1]; // 정기(본기)
    if (bongi) sipseongCount[sipseongOf(ilgan, bongi)] += 1;
  }

  // 대운
  const genderInt = input.gender === 'male' ? 1 : 0;
  const yun = ec.getYun(genderInt);
  const direction = daewoonDirection(pillars.year.gan, input.gender);
  const daewoon: Daewoon[] = [];
  for (const dy of yun.getDaYun()) {
    const gz = dy.getGanZhi();
    if (!gz || gz.length !== 2) continue; // 起运 전 구간(빈 간지) 스킵
    const g = gan(gz.charAt(0));
    const j = ji(gz.charAt(1));
    daewoon.push({
      startAge: dy.getStartAge(),
      startYear: dy.getStartYear(),
      gan: g,
      ji: j,
      ganji: g + j,
      ganSipseong: sipseongOf(ilgan, g),
      jiSipseong: sipseongOf(ilgan, (JIJANGGAN[j].at(-1) as Cheongan)),
    });
  }

  const woljji = pillars.month.ji;

  const gansByPos = { year: pillars.year.gan, month: pillars.month.gan, day: pillars.day.gan, hour: pillars.hour.gan };
  const jisByPos = { year: pillars.year.ji, month: pillars.month.ji, day: pillars.day.ji, hour: pillars.hour.ji };
  const relations = analyzeRelations(gansByPos, jisByPos);
  const sinsal = analyzeSinsal(gansByPos, jisByPos);
  const measurements = analyzeMeasurements({
    ilgan,
    ilganOhaeng: CHEONGAN_OHAENG[ilgan],
    gans: gansByPos,
    jis: jisByPos,
    woljji,
    season: JIJI_SEASON[woljji],
    ohaengCount,
  });

  return {
    input,
    effectiveSolar: effective,
    solarCorrectionMinutes: Math.round(correction),
    lunar: { year: lunar.getYear(), month: lunar.getMonth(), day: lunar.getDay(), isLeap: lunar.getMonth() < 0 },
    ilgan,
    ilganOhaeng: CHEONGAN_OHAENG[ilgan],
    ilganEumyang: CHEONGAN_EUMYANG[ilgan],
    pillars,
    season: JIJI_SEASON[woljji],
    woljji,
    ohaengCount,
    sipseongCount,
    daewoonDirection: direction,
    daewoon,
    relations,
    sinsal,
    measurements,
  };
}
