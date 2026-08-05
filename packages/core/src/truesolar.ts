// ─────────────────────────────────────────────────────────────────────────
// 진태양시(眞太陽時) 보정
// 시계 시각(표준시) → 출생지의 실제 태양 남중 기준 시각.
// 보정량 = 경도차 보정 + 균시차(equation of time).
//   경도차(분) = (경도 − 표준자오선) × 4
//   한국 표준자오선 = 동경 135°  →  서울(126.98°)은 약 −32분
// 이 보정은 특히 시주(時柱) 경계와 자정 부근 일주 경계에 영향을 준다.
// ─────────────────────────────────────────────────────────────────────────

/** 한국 표준자오선 (동경 135°, KST = UTC+9) */
export const KOREA_STANDARD_MERIDIAN = 135;

/**
 * 균시차(분) 근사. N = 1월 1일부터의 일수(1-based).
 * EoT = 9.87·sin(2B) − 7.53·cos(B) − 1.5·sin(B),  B = 2π(N−81)/364
 * 오차 ±0.5분 수준의 표준 근사식.
 */
export function equationOfTimeMinutes(dayOfYear: number): number {
  const B = (2 * Math.PI * (dayOfYear - 81)) / 364;
  return 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);
}

/** 그 해 1월 1일 기준 며칠째인지 (1-based). 율리우스/그레고리력 무관 근사. */
export function dayOfYear(year: number, month: number, day: number): number {
  const cum = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const leapAdj = isLeap && month > 2 ? 1 : 0;
  return (cum[month - 1] ?? 0) + day + leapAdj;
}

export interface SolarCorrectionOptions {
  longitude?: number | undefined;
  /**
   * IANA 타임존(예: 'Asia/Seoul'). 지정 시 출생 시각의 실제 UTC 오프셋으로
   * 유효 표준자오선을 산출 → 한국 역사 표준시(127.5°)·서머타임·해외출생 자동 반영.
   */
  timezone?: string | undefined;
  /** timezone 미지정 시의 표준자오선 (기본 한국 135°) */
  standardMeridian?: number | undefined;
  useEquationOfTime?: boolean;
  enabled?: boolean;
}

/**
 * 주어진 벽시계 시각에서 IANA 타임존의 UTC 오프셋(분).
 * Node/브라우저 내장 tz 데이터(역사 전환·서머타임 포함)를 신뢰 출처로 사용.
 * 벽시계 입력을 UTC로 가정한 1패스 근사(오프셋은 DST 경계 외엔 하루 내 불변).
 */
export function tzOffsetMinutes(
  timezone: string,
  year: number, month: number, day: number, hour: number, minute: number,
): number {
  const guess = new Date(Date.UTC(year, month - 1, day, hour, minute));
  const dtf = new Intl.DateTimeFormat('en-US', {
    timeZone: timezone, hour12: false,
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(dtf.formatToParts(guess).map((x) => [x.type, x.value]));
  const asUTC = Date.UTC(+p.year!, +p.month! - 1, +p.day!, +p.hour! % 24, +p.minute!, +p.second!);
  return (asUTC - guess.getTime()) / 60000;
}

/** 출생 시점의 유효 표준자오선(°). timezone 있으면 오프셋÷4, 없으면 standardMeridian. */
export function effectiveStandardMeridian(
  opts: SolarCorrectionOptions,
  year: number, month: number, day: number, hour: number, minute: number,
): number {
  if (opts.timezone) return tzOffsetMinutes(opts.timezone, year, month, day, hour, minute) / 4;
  return opts.standardMeridian ?? KOREA_STANDARD_MERIDIAN;
}

/** 적용할 총 보정량(분). enabled=false 또는 longitude 미지정이면 0. */
export function solarCorrectionMinutes(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  opts: SolarCorrectionOptions,
): number {
  const { longitude, useEquationOfTime = true, enabled = true } = opts;
  if (!enabled || longitude == null) return 0;
  const stdMeridian = effectiveStandardMeridian(opts, year, month, day, hour, minute);
  const lonCorrection = (longitude - stdMeridian) * 4;
  const eot = useEquationOfTime ? equationOfTimeMinutes(dayOfYear(year, month, day)) : 0;
  return lonCorrection + eot;
}

/**
 * 시계 시각에 보정(분)을 적용해 보정된 시각 필드를 반환.
 * JS Date로 분 단위 가감 후 분해(월 경계·일 경계·연 경계 안전 처리).
 */
export function applyCorrection(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  correctionMinutes: number,
): { year: number; month: number; day: number; hour: number; minute: number } {
  const d = new Date(year, month - 1, day, hour, minute, 0, 0);
  d.setMinutes(d.getMinutes() + Math.round(correctionMinutes));
  return {
    year: d.getFullYear(),
    month: d.getMonth() + 1,
    day: d.getDate(),
    hour: d.getHours(),
    minute: d.getMinutes(),
  };
}
