// ─────────────────────────────────────────────────────────────────────────
// 세운(歲運)·월운(月運) — 시간에 따라 들어오는 운.
// 원국(SajuChart)에 박지 않고 함수로 제공(무한 시계열). 일간 기준 십성 포함.
// 세운/월운의 간지는 검증된 lunar-typescript로 산출(절기 기준).
// ─────────────────────────────────────────────────────────────────────────

import { Solar } from 'lunar-typescript';
import type { Cheongan, Jiji, Sipseong } from './types';
import { gan, ji } from './hanja';
import { sipseongOf } from './sipseong';
import { JIJANGGAN } from './constants';

/** 세운/월운 한 칸 */
export interface LuckPillar {
  gan: Cheongan;
  ji: Jiji;
  ganji: string;
  /** 일간 기준 천간 십성 */
  ganSipseong: Sipseong;
  /** 일간 기준 지지 본기(정기) 십성 */
  jiSipseong: Sipseong;
}

function luckFromGanZhi(ilgan: Cheongan, ganHanja: string, jiHanja: string): LuckPillar {
  const g = gan(ganHanja);
  const j = ji(jiHanja);
  return {
    gan: g,
    ji: j,
    ganji: g + j,
    ganSipseong: sipseongOf(ilgan, g),
    jiSipseong: sipseongOf(ilgan, JIJANGGAN[j].at(-1) as Cheongan),
  };
}

/**
 * 세운: 해당 연도의 연주(年柱). 절기(입춘) 기준이므로 연중(6/1 정오)으로 산출해
 * 입춘 경계 모호함을 피한다.
 */
export function seunOf(ilgan: Cheongan, year: number): LuckPillar & { year: number } {
  const ec = Solar.fromYmdHms(year, 6, 1, 12, 0, 0).getLunar().getEightChar();
  return { year, ...luckFromGanZhi(ilgan, ec.getYearGan(), ec.getYearZhi()) };
}

/**
 * 월운: 해당 양력 날짜가 속한 월주(月柱). 월주는 절기 중순에 바뀌므로
 * 특정 날짜를 받아 그 시점의 월주를 돌려준다(기본 15일 정오).
 */
export function wolunOf(
  ilgan: Cheongan,
  year: number,
  month: number,
  day = 15,
): LuckPillar & { year: number; month: number; day: number } {
  const ec = Solar.fromYmdHms(year, month, day, 12, 0, 0).getLunar().getEightChar();
  return { year, month, day, ...luckFromGanZhi(ilgan, ec.getMonthGan(), ec.getMonthZhi()) };
}

/** 세운을 연속 범위로 나열 */
export function seunRange(ilgan: Cheongan, fromYear: number, toYear: number): Array<LuckPillar & { year: number }> {
  const out: Array<LuckPillar & { year: number }> = [];
  for (let y = fromYear; y <= toYear; y++) out.push(seunOf(ilgan, y));
  return out;
}
