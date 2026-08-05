// ─────────────────────────────────────────────────────────────────────────
// 격국·용신 "측정층" (myeongri-rules/references/{gyeokguk,yongsin}.md 근거)
// 결정론적 재료만 산출: 투출 분석 · 강약 신호 · 조후 좌표.
// ⚠ 판정(격 선택, 용신 선정=억부 vs 조후)은 정답이 하나가 아니므로 토론(BE)의 몫.
//   여기서 band/borderline/hint는 "측정"이지 "결정"이 아니다.
// ─────────────────────────────────────────────────────────────────────────

import type {
  Cheongan, Jiji, Ohaeng, PillarPosition, Season,
  Measurements, TuchulAnalysis, TuchulItem, StrengthAnalysis, JohuAnalysis, JijangganRole,
} from './types';
import { JIJANGGAN, CHEONGAN_OHAENG } from './constants';
import { sipseongOf, sipseongGroup } from './sipseong';

const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x));

function rolesFor(n: number): JijangganRole[] {
  return n === 3 ? ['여기', '중기', '본기'] : ['여기', '본기'];
}

interface MeasureInput {
  ilgan: Cheongan;
  ilganOhaeng: Ohaeng;
  gans: Record<PillarPosition, Cheongan>;
  jis: Record<PillarPosition, Jiji>;
  woljji: Jiji;
  season: Season;
  ohaengCount: Record<Ohaeng, number>;
}

const ALL_POS: readonly PillarPosition[] = ['year', 'month', 'day', 'hour'];

function analyzeTuchul(p: MeasureInput): TuchulAnalysis {
  const hidden = JIJANGGAN[p.woljji];
  const roles = rolesFor(hidden.length);
  const items: TuchulItem[] = hidden.map((g, i) => {
    const positions = ALL_POS.filter((pos) => p.gans[pos] === g);
    return {
      gan: g,
      role: roles[i]!,
      exposed: positions.length > 0,
      positions,
      sipseong: sipseongOf(p.ilgan, g),
    };
  });
  const bongi = hidden[hidden.length - 1]!;
  // 투출 후보: 투출한 지장간의 십성 (본기 우선 정렬, 중복 십성 제거)
  const seen = new Set<string>();
  const candidateGyeok = [...items]
    .filter((it) => it.exposed)
    .sort((a, b) => (a.role === '본기' ? -1 : 0) - (b.role === '본기' ? -1 : 0))
    .flatMap((it) => {
      if (seen.has(it.sipseong)) return [];
      seen.add(it.sipseong);
      return [{ sipseong: it.sipseong, via: it.gan }];
    });
  return { woljji: p.woljji, jijanggan: items, bongi, candidateGyeok, fallbackGyeok: sipseongOf(p.ilgan, bongi) };
}

function analyzeStrength(p: MeasureInput): StrengthAnalysis {
  const W_GAN = 1, W_JI_MONTH = 3, W_JI_OTHER = 2;
  let helping = 0, draining = 0;

  const isHelp = (g: Cheongan) => {
    const grp = sipseongGroup(sipseongOf(p.ilgan, g));
    return grp === '비겁' || grp === '인성';
  };

  // 천간 (일간 자신은 측정 대상에서 제외)
  for (const pos of ['year', 'month', 'hour'] as const) {
    if (isHelp(p.gans[pos])) helping += W_GAN; else draining += W_GAN;
  }
  // 지지 본기 (월지 가중)
  for (const pos of ALL_POS) {
    const bongi = JIJANGGAN[p.jis[pos]].at(-1) as Cheongan;
    const w = pos === 'month' ? W_JI_MONTH : W_JI_OTHER;
    if (isHelp(bongi)) helping += w; else draining += w;
  }

  // 득령: 월지 본기가 일간을 돕는가
  const woljjiBongi = JIJANGGAN[p.woljji].at(-1) as Cheongan;
  const deukryeong = isHelp(woljjiBongi);

  // 통근: 일간과 같은 오행 뿌리(지장간)가 있는 지지
  const tonggeun = ALL_POS.filter((pos) =>
    JIJANGGAN[p.jis[pos]].some((g) => CHEONGAN_OHAENG[g] === p.ilganOhaeng),
  );

  const ratio = helping / (helping + draining);
  const band: StrengthAnalysis['band'] = ratio >= 0.55 ? '신강' : ratio <= 0.45 ? '신약' : '중화';
  const borderline = Math.abs(ratio - 0.5) <= 0.08;

  return { deukryeong, tonggeun, helping, draining, ratio: Number(ratio.toFixed(3)), band, borderline };
}

function analyzeJohu(p: MeasureInput): JohuAnalysis {
  const oc = p.ohaengCount;
  const seasonTemp: Record<Season, number> = { 여름: 0.5, 겨울: -0.5, 봄: 0.2, 가을: -0.2, 환절기: 0 };
  let temperature = seasonTemp[p.season];
  temperature += clamp((oc.화 - oc.수) * 0.12, -0.5, 0.5);
  temperature = clamp(temperature, -1, 1);

  let humidity = (oc.수 - oc.화) * 0.12 + (oc.금 * 0.5 - oc.토 * 0.5) * 0.12;
  if (p.season === '겨울') humidity += 0.15;
  if (p.season === '여름') humidity -= 0.1;
  humidity = clamp(humidity, -1, 1);

  const parts: string[] = [];
  if (temperature <= -0.3) parts.push('한(寒) → 火 조후 후보');
  else if (temperature >= 0.3) parts.push('난(暖) → 水 조후 후보');
  else parts.push('온도 중화');
  if (humidity <= -0.3) parts.push('조(燥) → 水/濕 보충 후보');
  else if (humidity >= 0.3) parts.push('습(濕) → 火/燥 보충 후보');

  return {
    season: p.season,
    temperature: Number(temperature.toFixed(3)),
    humidity: Number(humidity.toFixed(3)),
    hint: parts.join(' · ') + ' (재료 — 결정은 토론)',
  };
}

export function analyzeMeasurements(p: MeasureInput): Measurements {
  return { tuchul: analyzeTuchul(p), strength: analyzeStrength(p), johu: analyzeJohu(p) };
}
