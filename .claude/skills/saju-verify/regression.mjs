// ─────────────────────────────────────────────────────────────────────────
// 교차검증 ②: 엔진 회귀 검사
// computeChart 출력(정규화·십성·대운)을 동결된 baseline(reference-cases.json)과 대조.
// 八字 자체는 crosscheck.mjs(독립 라이브러리 합의)로 별도 입증됨.
//   실행: npx tsx .claude/skills/saju-verify/regression.mjs
// baseline을 의도적으로 갱신하려면: REGEN=1 npx tsx ... (재생성 후 사람이 검토)
// ─────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { computeChart } from '@sajoo/core';

const here = fileURLToPath(new URL('.', import.meta.url));
const casesPath = here + 'reference-cases.json';
const cases = JSON.parse(readFileSync(casesPath, 'utf8'));

function actualOf(input) {
  const c = computeChart(input);
  return {
    ganji: { year: c.pillars.year.ganji, month: c.pillars.month.ganji, day: c.pillars.day.ganji, hour: c.pillars.hour.ganji },
    ilgan: c.ilgan, ilganOhaeng: c.ilganOhaeng, woljji: c.woljji, season: c.season,
    ohaengCount: c.ohaengCount, daewoonDirection: c.daewoonDirection,
    firstDaewoon: c.daewoon[0]
      ? { startAge: c.daewoon[0].startAge, ganji: c.daewoon[0].ganji, ganSipseong: c.daewoon[0].ganSipseong }
      : null,
  };
}

if (process.env.REGEN === '1') {
  const regen = cases.map((c) => ({ input: c.input, expect: actualOf(c.input) }));
  writeFileSync(casesPath, JSON.stringify(regen, null, 2) + '\n');
  console.log(`baseline 재생성 완료 (${regen.length}건). 변경분을 반드시 사람이 검토할 것.`);
  process.exit(0);
}

let pass = 0;
const fails = [];
for (const { input, expect } of cases) {
  const actual = actualOf(input);
  const diffs = [];
  const a = JSON.stringify(actual), e = JSON.stringify(expect);
  if (a !== e) {
    // 필드별 diff
    for (const k of Object.keys(expect)) {
      const ev = JSON.stringify(expect[k]), av = JSON.stringify(actual[k]);
      if (ev !== av) diffs.push(`      ${k}: 기대 ${ev} ≠ 실제 ${av}`);
    }
  }
  const label = `${input.year}-${input.month}-${input.day} ${input.calendar}/${input.gender}`;
  if (!diffs.length) pass++;
  else fails.push(`  ✗ ${label}\n${diffs.join('\n')}`);
}

console.log(`교차검증 ② 엔진 회귀: ${pass}/${cases.length} 일치`);
if (fails.length) {
  console.log('\n불일치 (엔진 로직 변경됨 — 의도적이면 REGEN=1로 baseline 갱신):');
  for (const f of fails) console.log(f);
  process.exitCode = 1;
} else {
  console.log('✓ 엔진 출력이 baseline과 완전 일치.');
}
