---
description: 로스터(또는 CSV) → 전원 결정론 명식 계산 → out/charts.json + out/facts/*.txt
argument-hint: [CSV 경로] (생략 시 apps/batch/data/roster.json 사용)
allowed-tools: Bash(npx tsx:*), Bash(ls:*), Read, Write
---

대상자 전원의 명식을 계산해 해석 파이프라인의 **사실 레이어**를 만든다. 입력: `$ARGUMENTS`

## 1. 로스터 확보

`$ARGUMENTS`가 **CSV 경로면** 그 파일을 Read 해서 `apps/batch/data/roster.json`으로 변환한다.
형식은 `apps/batch/data/roster.example.json`을 따른다.

- `id` — 없으면 `p01`, `p02` … 순번으로 부여
- `time` — 시각 미상이면 반드시 `null` (정오로 임의 추정하지 마라. 3주 분석 대상이 된다)
- `gender` — `male` / `female`
- 원문 표기가 애매하면(예: 음력 여부 불명, 오전/오후 불명) **추측하지 말고 목록으로 물어라**

`$ARGUMENTS`가 **비어 있으면** 기존 `apps/batch/data/roster.json`을 쓴다. 파일이 없으면
example을 복사해 채우라고 안내하고 멈춘다.

> ⚠ `apps/batch/data/*.json`과 `DOCS/`는 gitignore 대상이다. 개인정보를 커밋하지 마라.

## 2. 계산

```bash
npx tsx apps/batch/src/ingest.ts
```

기준 시점은 기본이 오늘이다. 특정 시점으로 고정하려면 `SAJOO_YEAR` / `SAJOO_MONTH`를 앞에 붙인다.

출생지 매핑 실패 에러가 나면 `apps/batch/src/places.ts`의 `TABLE`에 도시 경도·타임존을
추가하고 다시 돌린다. 경도는 시청 근사치면 충분하다(진태양시 분 단위 보정에만 쓰인다).

## 3. 검증

계산 코어를 손댔거나 결과가 의심스러우면 `saju-verify` 스킬로 교차검증한다.

## 4. 보고

콘솔 요약표를 그대로 보여주고, 다음을 짚어라.

- 총 인원 / 시각 미상 인원(3주 분석 대상)
- 강약 경계(`*` 표시)에 걸린 사람 — 학파 판단이 갈릴 수 있는 명식
- 격 후보가 비어 본기로 떨어진 사람

이제 `/saju-report`(개인)와 `/saju-group`(그룹)을 돌릴 수 있다.
