// 개인 리포트 — 4학파 실제 토론(제안→반박→종합) → 문장형 리포트 재작성.
//
// 실행: Workflow({ scriptPath: "<이 파일 절대경로>", args: { base, people } })
//   args.base   저장소 루트 절대경로 (예: "/home/me/Repository/sajoo")
//   args.people [{ id, name, gender: '남'|'여', hourKnown: boolean }, ...]
//               → /saju-report 커맨드가 out/charts.json 에서 뽑아 넘긴다.
// 중단분만 이어가려면: Workflow({ scriptPath, args, resumeFromRunId: "<직전 runId>" })
//
// ※ 워크플로 스크립트는 파일시스템에 접근할 수 없다. 대상자 명단은 반드시
//   args로 주입한다 — 개인정보를 이 파일에 하드코딩하지 않는다.
export const meta = {
  name: 'saju-debate-reports',
  description: '대상자 각각에 대해 4학파 실제 토론(제안→반박→종합)을 돌리고, 문장형 서술로 개인 리포트를 재작성',
  phases: [
    { title: 'Propose', detail: '학파별(억부·조후·격국·병약) 용신/격+성격 제안' },
    { title: 'Rebut', detail: '서로의 주장을 보고 반박·수정' },
    { title: 'Write', detail: '심판 종합 + 문장형 리포트 재작성(파일 덮어쓰기)' },
  ],
}

const BASE = args?.base
const PEOPLE = args?.people
if (!BASE) throw new Error('args.base(저장소 루트 절대경로)가 필요하다')
if (!Array.isArray(PEOPLE) || !PEOPLE.length) {
  throw new Error('args.people 이 비었다 — [{id, name, gender, hourKnown}] 형태로 넘겨라')
}

const INTERPRET = `${BASE}/apps/batch/INTERPRET.md`
const RULES = `${BASE}/.claude/skills/myeongri-rules/references`

// 학파 입장(stance)은 .claude/agents/saju-*.md 가 단일 출처다.
// 여기서는 누구를 부를지만 지정한다 — 입장을 여기에 복붙하면 두 곳이 갈라진다.
const PERSONAS = [
  { key: '억부파', agentType: 'saju-eokbu' },
  { key: '조후파', agentType: 'saju-johu' },
  { key: '격국파', agentType: 'saju-gyeokguk' },
  { key: '병약파', agentType: 'saju-byeongyak' },
]

const commonRules = `[규칙] 명세서의 사실(팔자·십성·합충·신살·강약·조후·대운)은 확정 — 재계산·반박 금지. 근거는 제공된 규칙(SSOT)·INTERPRET.md에서만 인용. 한국어. 추측으로 사실을 지어내지 마라.`

function factsPath(id) { return `${BASE}/out/facts/${id}.txt` }
function reportPath(p) { return `${BASE}/out/people/${p.id}-${p.name}.md` }

const results = await pipeline(
  PEOPLE,
  // ── Stage 1: 제안 (4학파 병렬) ──
  async (p) => {
    const proposals = await parallel(PERSONAS.map((persona) => () =>
      agent(
        `${commonRules}\n\n` +
        `먼저 읽어라: ${factsPath(p.id)} (이 사람의 확정 명식), ${INTERPRET} (해석 기준), ${RULES}/ (규칙 SSOT 중 필요한 것).\n\n` +
        `[과제] ${p.name}(${p.gender})의 사주를 너의 학파 관점으로 분석하라. (1) 용신과 격을 규칙 인용해 제시하고, (2) 그것이 이 사람의 전반적 기질과 업무 스타일에 무엇을 의미하는지 문장형으로 6~8문장 서술하라. 단정이 아니라 "경향"으로.`,
        { label: `${p.id}:${persona.key}:제안`, phase: 'Propose', agentType: persona.agentType },
      ).then((text) => ({ school: persona.key, text }))
    ))
    return { p, proposals: proposals.filter(Boolean) }
  },
  // ── Stage 2: 반박 (4학파 병렬, 다른 학파 주장 열람) ──
  async (prev) => {
    const { p, proposals } = prev
    const transcript = proposals.map((x) => `<${x.school}>\n${x.text}`).join('\n\n')
    const rebuttals = await parallel(PERSONAS.map((persona) => () =>
      agent(
        `${commonRules}\n\n` +
        `이 사람의 명식: ${factsPath(p.id)} / 기준: ${INTERPRET}\n\n` +
        `[지금까지 4학파 제안]\n${transcript}\n\n` +
        `[과제] 다른 학파 주장의 약점을 규칙 근거로 반박하고, 네 입장이 규칙상 약하면 수정하라. 특히 성격·업무 해석에서 어느 견해가 이 명식에 더 맞는지 4~6문장으로 논하라.`,
        { label: `${p.id}:${persona.key}:반박`, phase: 'Rebut', agentType: persona.agentType },
      ).then((text) => ({ school: persona.key, text }))
    ))
    return { p, proposals, rebuttals: rebuttals.filter(Boolean) }
  },
  // ── Stage 3: 심판 종합 + 문장형 리포트 재작성 ──
  async (prev) => {
    const { p, proposals, rebuttals } = prev
    const transcript =
      '[제안]\n' + proposals.map((x) => `<${x.school}> ${x.text}`).join('\n\n') +
      '\n\n[반박]\n' + rebuttals.map((x) => `<${x.school}> ${x.text}`).join('\n\n')
    const summary = await agent(
      `${p.name}(${p.gender})의 개인 사주 리포트를 "문장형 서술"로 쓴다.\n${commonRules}\n\n` +
      `읽을 것:\n- 명식 사실: ${factsPath(p.id)}\n- 해석 기준(십성/오행/신살/육각형/MBTI/운세/연애5기둥/의학/취향): ${INTERPRET}\n- 기존 리포트가 있다면(계산된 수치=육각형 점수·운세 월표·MBTI·5기둥 등을 보존하고 문장만 풀 것): ${reportPath(p)}\n\n` +
      `[아래는 이 사람에 대한 4학파의 실제 토론 전문이다 — ③섹션은 이 토론을 근거로 서술하라]\n${transcript}\n\n` +
      `[집필 지침]\n` +
      `- 불릿 나열·한 줄 설명이 아니라 풍부한 설명 문단(문장형)으로 써라. 왜 그런지 명식 근거(십성·오행·강약·신살)를 문장 안에서 짚어가며 설명.\n` +
      `- 섹션 구조: ⓪한줄캐릭터+해시태그+추정MBTI / ①프로필(신체·기질·강점·약점) / ②성격 육각형(6축 바+근거) / ③해석방법별 성격(억부·조후·격국·병약 — 위 실제 토론의 제안과 반박을 서사로 풀고, 베스트 해석+적합직무로 종합) / ④업무 성향 / ⑤운세(올해 세운 + 남은 달, 승진·금전·조심) / ⑥연애(잘 맞는 이성 5기둥 카드) / 🩺의학 주의 / 🍽️취향 / 📎부록(명식).\n` +
      `- 육각형 점수·운세 월별 십성·MBTI·5기둥 표는 명세서 값을 그대로 쓰되, 각 항목에 "왜 이 점수/이 달이 그런지" 설명 문장을 덧붙여라. 표는 표로 두되 그 앞뒤에 해설 문단을 추가.\n` +
      `- ③은 단순 요약이 아니라 "억부파는 …라 보았고, 이에 조후파가 …라 반박했으며, 격국파는 …, 종합하면 …" 식으로 토론의 흐름이 드러나게.\n` +
      `- ${p.hourKnown ? '시각 있음 → 4주 전부 사용.' : '시각 미상 → 시주 제외(3주). 그 점을 명시.'} ${p.gender === '여' ? '여성 배우자성=관성.' : '남성 배우자성=재성.'}\n` +
      `- 상단·하단 엔터테인먼트 면책, 의학 섹션 면책 유지. 모든 단정은 "경향".\n` +
      `- 분량은 충분히 길게. 읽는 재미가 있게.\n\n` +
      `완성된 전체 리포트(마크다운)를 ${reportPath(p)} 에 Write로 써라. 그 후 "(id) (이름) 작성 완료 — (한줄 핵심)" 형식 한 줄만 반환.`,
      { label: `${p.id}:종합집필`, phase: 'Write', agentType: 'saju-judge' },
    )
    return { id: p.id, name: p.name, summary }
  },
)

log(`완료: ${results.filter(Boolean).length}/${PEOPLE.length}명 리포트 작성`)
return results.filter(Boolean)
