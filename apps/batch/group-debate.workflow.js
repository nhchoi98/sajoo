// 그룹 분석 — 세 관점의 토론(제안→상호 비판→종합) → out/group.md 작성.
//
// 실행: Workflow({ scriptPath: "<이 파일 절대경로>", args: { base, people, excluded } })
//   args.base     저장소 루트 절대경로
//   args.people   [{ id, name, gender, summary }, ...]
//                 summary = "신금 신약 식신격 / 화↑·목0" 같은 한 줄 명식 요약.
//                 → /saju-group 커맨드가 out/charts.json 에서 뽑아 넘긴다.
//   args.excluded (선택) 본인 요청으로 그룹 분석에서 빠진 사람 이름 배열.
//
// ※ 워크플로 스크립트는 파일시스템에 접근할 수 없다. 명단은 반드시 args로
//   주입한다 — 개인정보를 이 파일에 하드코딩하지 않는다.
export const meta = {
  name: 'saju-group-debate',
  description: '그룹 분석(비슷/상극·팀조합·랭킹)을 다중 에이전트 토론(관점별 제안→상호 비판→종합)으로 작성 → out/group.md',
  phases: [
    { title: 'Propose', detail: '세 관점(오행·조후 / 십성·격 / 강약·신살)이 각자 그룹화·팀조합 제안' },
    { title: 'Critique', detail: '서로의 묶음·팀의 약점(충 겹침·근거 부족) 비판' },
    { title: 'Synthesize', detail: '심판이 토론 종합해 group.md 문장형 작성' },
  ],
}

const BASE = args?.base
const PEOPLE = args?.people
const EXCLUDED = args?.excluded ?? []
if (!BASE) throw new Error('args.base(저장소 루트 절대경로)가 필요하다')
if (!Array.isArray(PEOPLE) || PEOPLE.length < 2) {
  throw new Error('args.people 이 2명 미만이다 — [{id, name, gender, summary}] 형태로 넘겨라')
}

const INTERPRET = `${BASE}/apps/batch/INTERPRET.md`
const CHARTS = `${BASE}/out/charts.json`
const GROUP_PATH = `${BASE}/out/group.md`
const PEOPLE_DIR = `${BASE}/out/people`

const N = PEOPLE.length
const ROSTER = PEOPLE.map((p) => `${p.id} ${p.name} ${p.gender} ${p.summary}`).join('\n')
const excludeNote = EXCLUDED.length
  ? `\n★다음 인원은 본인 요청으로 제외 — 절대 포함 금지: ${EXCLUDED.join(', ')}\n`
  : ''

const common =
  `대상은 아래 ${N}명이다.${excludeNote}\n${ROSTER}\n\n` +
  `자료: 결정론 명식 ${CHARTS} (일간·오행분포·강약·격·신살·합충·세운/월운), 해석기준 ${INTERPRET}, ` +
  `개인 리포트 ${PEOPLE_DIR}/*.md (캐릭터·육각형·운세 디테일). 사실은 재계산 금지, 근거로만 인용. 한국어.`

const LENSES = [
  { key: '오행·조후 관점', focus: '오행 분포 거리·한난조습·결핍/과다 상보를 중심으로 비슷/상극/팀조합을 본다.' },
  { key: '십성·격 관점', focus: '격국과 십성 역할(기획=인성/식상, 추진=비겁/관, 관리=재/정관)의 분담·충돌을 중심으로 본다.' },
  { key: '강약·신살 관점', focus: '신강/신약 보완, 천간충·지지충, 원진·귀문·괴강·양인 등 신살 충돌을 중심으로 본다.' },
]

phase('Propose')
const proposals = await parallel(LENSES.map((l) => () =>
  agent(
    `너는 사주 그룹 분석가다. [관점] ${l.key} — ${l.focus}\n${common}\n\n` +
    `[과제] 이 관점으로 다음을 제안하라(근거를 명식 신호로): ① 비슷한 사람 묶음 3~5개, ② 상극 묶음 2~4개, ` +
    `③ 업무 궁합(시너지/충돌) 조합, ④ 최상의 팀 3~5인 3~4팀, ⑤ 남은 기간 승진·금전·조심 랭킹, ⑥ 취향(입맛·영화) 묶기. 간결한 구조로.`,
    { label: `group:${l.key}:제안`, phase: 'Propose' },
  ).then((text) => ({ lens: l.key, text }))
))
const okProps = proposals.filter(Boolean)

phase('Critique')
const transcript = okProps.map((x) => `<${x.lens}>\n${x.text}`).join('\n\n')
const critiques = await parallel(LENSES.map((l) => () =>
  agent(
    `너는 사주 그룹 분석가다. [관점] ${l.key} — ${l.focus}\n${common}\n\n` +
    `[세 관점의 제안]\n${transcript}\n\n` +
    `[과제] 다른 관점 제안의 약점을 짚어라: 팀에 충(천간충·지지충)이 겹치지 않는지, 신강 대장이 한 팀에 몰리지 않는지, ` +
    `근거가 약한 묶음은 없는지, 랭킹이 운세 십성과 맞는지. 합의 가능한 최종안 방향을 4~6문장으로 제시.`,
    { label: `group:${l.key}:비판`, phase: 'Critique' },
  ).then((text) => ({ lens: l.key, text }))
))
const okCrit = critiques.filter(Boolean)

phase('Synthesize')
const full =
  '[제안]\n' + okProps.map((x) => `<${x.lens}> ${x.text}`).join('\n\n') +
  '\n\n[비판·수렴]\n' + okCrit.map((x) => `<${x.lens}> ${x.text}`).join('\n\n')

const result = await agent(
  `위 세 관점의 토론을 종합해 그룹 리포트를 "문장형 서술"로 작성한다.\n${common}\n\n` +
  `[토론 전문]\n${full}\n\n` +
  `[집필 지침]\n` +
  (EXCLUDED.length
    ? `- ★${EXCLUDED.join(', ')} 절대 제외. 상단에 "본인 요청에 따라 그룹 분석에서 제외" 안내 1줄 + ${N}명 명시.\n`
    : `- 상단에 대상 ${N}명 명시.\n`) +
  `- 섹션: 👥전원 한눈에(${N}명 표) / 🤝비슷한 사람(근거) / ⚔️상극(근거) / 🧩업무 궁합(시너지·충돌) / 🏆최상의 팀 조합(3~4팀, 각 팀에 왜 강한지 해설 문단 + 팀 별명) / 📅남은 기간 승진·금전·조심 랭킹 / 🍽️🎬취향 묶기.\n` +
  `- 각 묶음·팀·랭킹에 "왜 그런지" 명식 근거(일간·오행·강약·격·신살·충·운세 십성)를 풀어 설명하는 문단을 붙여라. 단순 나열 금지.\n` +
  `- 팀 구성은 오행 균형 + 십성 역할 분담 + 강약 섞기 + 충/주도권 분리 원칙. 토론에서 지적된 충 겹침·대장 쏠림을 피해라.\n` +
  `- 엔터테인먼트 면책 유지. 모든 단정은 "경향".\n\n` +
  `완성본을 ${GROUP_PATH} 에 Write로 써라. 그 후 "group.md 작성 완료 — (한줄 핵심)"만 반환.`,
  { label: 'group:종합집필', phase: 'Synthesize', agentType: 'saju-judge' },
)

log('group.md 토론 기반 작성 완료')
return result
