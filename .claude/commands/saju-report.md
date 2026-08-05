---
description: 4학파(억부·조후·격국·병약) 실제 토론 → 개인 리포트 작성 (다중 에이전트 워크플로)
argument-hint: <id|all> (예: p01 / p01,p03 / all)
allowed-tools: Bash(ls:*), Read, Workflow
---

대상자 개인 리포트를 **4학파 토론(제안→반박→종합)** 으로 작성한다. 대상: `$ARGUMENTS`

## 1. 사전 조건 확인

`out/charts.json`과 `out/facts/*.txt`가 있어야 한다. 없으면 `/saju-ingest`를 먼저 돌리라고
안내하고 멈춘다. 사실 레이어 없이 토론하면 에이전트가 만세력을 지어낸다.

```bash
ls out/facts/ 2>/dev/null | head
```

## 2. 대상 선별

`out/charts.json`을 Read 해서 대상자 배열을 만든다.

- `$ARGUMENTS`가 `all`이거나 비었으면 전원
- 쉼표로 구분된 id 목록이면 그 사람들만
- 존재하지 않는 id가 있으면 그것만 짚고 나머지는 진행한다

각 항목을 워크플로가 받는 형태로 변환한다.

```
{ id, name, gender: '남'|'여', hourKnown: <time !== null> }
```

`gender`는 charts.json의 `male`/`female`을 `남`/`여`로 바꾼다. `hourKnown`은 `person.time`이
`null`이 아니면 `true`다 — 이 값이 리포트가 4주를 쓸지 3주를 쓸지 결정하므로 정확해야 한다.

## 3. 토론 실행

```
Workflow({
  scriptPath: "<저장소 절대경로>/apps/batch/person-debate.workflow.js",
  args: { base: "<저장소 절대경로>", people: [ …위에서 만든 배열… ] }
})
```

워크플로는 파일시스템에 접근할 수 없으므로 `base`와 `people`을 **반드시 args로 주입**해야 한다.
학파 입장은 `.claude/agents/saju-*.md`가 단일 출처이고 워크플로는 `agentType`으로 호출만 한다 —
프롬프트에 입장을 복붙하지 마라.

인원이 많으면 오래 걸린다. 중간에 끊겼다면 같은 세션에서 `resumeFromRunId`에 직전 runId를
넣어 재개한다(완료된 에이전트 결과는 캐시에서 즉시 반환된다).

## 4. 보고

`out/people/<id>-<이름>.md`가 사람 수만큼 생겼는지 확인하고, 누락된 대상이 있으면 그 id를
명시한다. 각 리포트의 한 줄 핵심을 모아 요약한다.

## 절대 규칙

- 사실(팔자·십성·합충·신살·강약·대운)은 factsheet에 확정되어 있다. 토론 대상은 **판단**(용신·격·해석)뿐이다.
- 로스터 내부 인물끼리 궁합·연애로 엮지 마라. 연애 섹션은 "○한 기질의 사람"이라는 추상 타입으로만 쓴다.
- 엔터테인먼트 면책을 리포트에서 빼지 마라.
