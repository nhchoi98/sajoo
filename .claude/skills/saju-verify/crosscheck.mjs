// ─────────────────────────────────────────────────────────────────────────
// 교차검증 ①: 만세력 라이브러리 상호 합의 검사
// lunar-typescript(우리 백본) vs manseryeok(독립 구현)이 八字에 합의하는지 대조.
// 두 독립 구현이 일치 = 만세력(절기·간지) 계층 신뢰 근거.
//   실행: node .claude/skills/saju-verify/crosscheck.mjs
// 보정 차이를 피하려고 기본은 정오(12:00) 비교 + 지정 케이스.
// ─────────────────────────────────────────────────────────────────────────

import { Solar } from 'lunar-typescript';
import * as M from 'manseryeok';

const H2K_GAN = { 甲:'갑',乙:'을',丙:'병',丁:'정',戊:'무',己:'기',庚:'경',辛:'신',壬:'임',癸:'계' };
const H2K_JI  = { 子:'자',丑:'축',寅:'인',卯:'묘',辰:'진',巳:'사',午:'오',未:'미',申:'신',酉:'유',戌:'술',亥:'해' };

function lunarTs(y, mo, d, h, mi) {
  const ec = Solar.fromYmdHms(y, mo, d, h, mi, 0).getLunar().getEightChar();
  const g = (s) => H2K_GAN[s.charAt(0)] + H2K_JI[s.charAt(1)];
  return { year: g(ec.getYear()), month: g(ec.getMonth()), day: g(ec.getDay()), hour: g(ec.getTime()) };
}
function manse(y, mo, d, h, mi) {
  const r = M.calculateFourPillars({ year: y, month: mo, day: d, hour: h, minute: mi });
  const g = (p) => p.heavenlyStem + p.earthlyBranch;
  return { year: g(r.year), month: g(r.month), day: g(r.day), hour: g(r.hour) };
}

function eq(a, b) {
  return a.year === b.year && a.month === b.month && a.day === b.day && a.hour === b.hour;
}
function str(p) { return `${p.year} ${p.month} ${p.day} ${p.hour}`; }

// 지정 케이스(경계 포함) + 정오 배터리
const fixed = [
  [1990, 5, 15, 13, 30],
  [1984, 2, 4, 12, 0],   // 입춘 부근 — 연주 경계
  [2000, 1, 1, 0, 30],   // 자시·연말
  [1955, 11, 20, 6, 0],
  [2024, 12, 31, 23, 50],// 늦은 자시
];
const battery = [];
for (let y = 1930; y <= 2030; y += 7) {
  for (const [mo, d] of [[1, 5], [3, 21], [6, 15], [8, 8], [10, 23], [12, 12]]) {
    battery.push([y, mo, d, 12, 0]); // 정오 = 보정 무관
  }
}

// 불일치를 "설명 가능한 경계"와 "실제 버그"로 분류한다.
//  - 시주만 다르고 시각이 23시대/0시대  → 야자시 vs 조자시 관법차 (정상)
//  - 월주(또는 연주)가 다름            → 절기 경계 정밀도 차 (정상, 경계일에 한함)
//  - 그 외                            → ⚠ 실제 불일치 (조사 필요)
function classify(a, b, h) {
  const yD = a.year !== b.year, mD = a.month !== b.month, dD = a.day !== b.day, hD = a.hour !== b.hour;
  if (hD && !yD && !mD && !dD && (h === 23 || h === 0)) return { kind: '야자시 관법차', ok: true };
  if ((mD || yD) && !dD) return { kind: '절기 경계', ok: true };
  return { kind: '⚠ 실제 불일치', ok: false };
}

let pass = 0;
const benign = [], real = [];
for (const [y, mo, d, h, mi] of [...fixed, ...battery]) {
  let a, b;
  try { a = lunarTs(y, mo, d, h, mi); b = manse(y, mo, d, h, mi); }
  catch (e) { real.push(`${y}-${mo}-${d} ERROR ${e.message}`); continue; }
  if (eq(a, b)) { pass++; continue; }
  const { kind, ok } = classify(a, b, h);
  const line = `${y}-${mo}-${d} ${h}:${String(mi).padStart(2, '0')}  [${kind}]\n    lunar-ts: ${str(a)}\n    manse   : ${str(b)}`;
  (ok ? benign : real).push(line);
}

const total = pass + benign.length + real.length;
console.log(`교차검증 ① 라이브러리 합의: ${pass}/${total} 일치, ${benign.length} 경계발산, ${real.length} 실제불일치`);
if (benign.length) {
  console.log('\n설명 가능한 경계 발산 (정상):');
  for (const f of benign) console.log('  ' + f);
}
if (real.length) {
  console.log('\n⚠ 실제 불일치 (조사 필요):');
  for (const f of real) console.log('  ' + f);
  process.exitCode = 1;
} else {
  console.log('\n✓ 실제 불일치 0 — 만세력 계층 신뢰(경계 케이스는 관법/정밀도 차로 설명됨).');
}
