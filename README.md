# sajoo

사주(명리) 분석 파이프라인 — **결정론 계산 위에 다중 에이전트 토론을 얹는다.**

만세력 계산은 코드가 하고, 해석은 학파 페르소나들이 규칙 문서를 근거로 토론해서 쓴다.
LLM이 만세력을 기억으로 추정하지 않게 만드는 것이 이 저장소의 설계 목표다.

> ⚠ 명리 해석에 기반한 **엔터테인먼트 콘텐츠**다. 채용·인사·평가·의학·재무 결정의 근거로 쓰지 않는다.

## 3계층

| 계층 | 위치 | 하는 일 |
|---|---|---|
| **1. 사실** | `packages/core` | 진태양시 보정 → 절기 → 사주팔자 → 십성·신살·강약·대운. 정답이 하나다 |
| **2. 규칙** | `.claude/skills/myeongri-rules` | 합충형파해·신살·격국·용신 판정 규칙 SSOT. 에이전트가 인용한다 |
| **3. 판단** | `.claude/agents` + `apps/batch/*.workflow.js` | 억부·조후·격국·병약 4학파가 토론하고 심판이 리포트를 쓴다 |

계층 1은 **토론 대상이 아니다.** 계층 3의 에이전트는 계산 결과(`out/facts/*.txt`)를 읽고,
거기 박힌 값만 근거로 삼는다. 자세한 규율은 [CLAUDE.md](CLAUDE.md).

## 시작하기

```bash
npm install
cp apps/batch/data/roster.example.json apps/batch/data/roster.json
# roster.json에 대상자를 채운다 (형식은 example 참고)
npx tsx apps/batch/src/ingest.ts
```

`out/charts.json`(구조화 명식)과 `out/facts/<id>.txt`(해석용 명세서)가 생긴다.

### 로스터 형식

```json
[
  {
    "id": "p01",
    "name": "홍길동",
    "gender": "male",
    "year": 1990, "month": 3, "day": 15,
    "time": [9, 30],
    "placeRaw": "서울"
  }
]
```

- `time` — 24시간제 `[시, 분]`. **미상이면 `null`** → 시주를 빼고 3주로만 분석한다. 정오로 임의 추정하지 마라
- `placeRaw` — 자유표기. `apps/batch/src/places.ts`가 경도·타임존으로 해석한다. 없는 도시는 `TABLE`에 추가
- `name` — 가명·이니셜을 써도 계산 결과는 같다
- 경로는 `SAJOO_ROSTER` 환경변수로 바꿀 수 있다

## 커맨드

Claude Code에서 슬래시 커맨드로 파이프라인을 돌린다.

| 커맨드 | 하는 일 |
|---|---|
| `/saju <생년월일> <시각> <출생지> <성별>` | 단건 명식 계산 + 해석 (로스터 불필요) |
| `/saju-ingest [csv]` | 로스터·CSV → 전원 계산 |
| `/saju-report <id\|all>` | 4학파 토론(제안→반박→종합) → 개인 리포트 |
| `/saju-group [제외할 이름]` | 세 관점 토론 → 그룹 궁합·팀 조합 |
| `/saju-luck <id> [YYYY-MM]` | 대운·세운·월운 흐름 |
| `/saju-verify` | 계산 코어 교차검증 |
| `/saju-pdf <md\|all>` | 리포트 → 인쇄용 PDF |

## 검증

계산 코어는 두 층위로 교차검증한다.

```bash
npm test        # 단위 테스트 (vitest)
npm run verify  # 만세력 2종 합의(lunar-typescript ↔ manseryeok) + 엔진 회귀 baseline
```

야자시 관법차(23~01시 출생)와 절기 경계 발산은 **정상**이다 — 두 라이브러리가 각자의
관법상 정답을 낸 것. 그 밖의 불일치는 조사 대상이다. 판정 기준은
`.claude/skills/saju-verify/SKILL.md`.

## 개인정보

입력이 **실명·생년월일시·출생지**다. 다음은 gitignore 대상이며 커밋하지 않는다.

- `apps/batch/data/*.json` — 로스터
- `DOCS/` — 원자료(설문 CSV 등)
- `out/` — 계산 결과·리포트·PDF (파일명에 실명이 들어간다)

소스코드나 워크플로 스크립트에 명단을 하드코딩하지 마라. 워크플로는 파일시스템에 접근할 수
없으므로 명단을 `args`로 주입한다.

## 라이선스

MIT — [LICENSE](LICENSE)
