---
name: saju-verify
description: 사주 계산 코어(Layer 1)의 정확성을 두 층위로 교차검증한다. (1) 독립 만세력 라이브러리(lunar-typescript vs manseryeok) 간 八字 합의, (2) 엔진 출력(정규화·십성·대운)의 회귀 baseline 대조. 계산 코어(src/core)를 수정했거나, 합충·신살·세운·격국·용신 로직을 추가한 뒤, 또는 "사주 계산이 맞는지" 확인할 때 실행하라.
---

# 사주 교차검증 (saju-verify)

계산 코어가 토론·해석이 딛고 설 **사실(fact) 레이어**다. 여기가 틀리면 그 위 모든 게 무너진다.
그래서 두 층위로 독립 검증한다.

## 언제 쓰나

- `src/core/`(engine·constants·sipseong·truesolar)를 수정한 직후
- 합충형파해·신살·세운·격국·용신 등 새 로직을 추가한 뒤
- "이 사주 계산이 맞아?"를 확인해야 할 때

## 실행

```bash
# ① 라이브러리 합의 — 두 독립 만세력이 八字에 동의하는가 (만세력 계층 신뢰)
node .claude/skills/saju-verify/crosscheck.mjs

# ② 엔진 회귀 — computeChart 출력이 동결 baseline과 일치하는가 (정규화·십성·대운)
npx tsx .claude/skills/saju-verify/regression.mjs
```

둘 다 통과(exit 0)면 계산 코어 신뢰. 하나라도 실패하면 아래 해석을 따른다.

## 결과 해석

### ① crosscheck.mjs
- `실제불일치 0` 이면 통과. 만세력 계층(절기·간지) 신뢰.
- **경계 발산**은 정상이며 버그가 아니다. 두 종류:
  - **야자시 관법차** — 23~01시 출생. lunar-typescript는 야자시(다음날 五鼠遁으로 時干),
    manseryeok는 조자시(당일 통합). 둘 다 각 관법상 정답. 우리 엔진은 lunar-typescript 관법.
  - **절기 경계** — 절기 시각 부근(연주=입춘, 월주=각 절입) 출생. 정오라도 그날이 절기 경계면
    어느 쪽 절기에 속하는지 두 라이브러리의 천문 정밀도가 미세하게 갈린다.
- `⚠ 실제 불일치`가 뜨면 = 경계로 설명 안 되는 차이 → **반드시 조사**.

### ② regression.mjs
- baseline(`reference-cases.json`)과 필드별 대조. 불일치 시 어떤 필드가 어떻게 바뀌었는지 출력.
- 불일치 = 엔진 로직이 바뀌었다는 뜻. **의도한 변경**이면 baseline을 갱신:
  ```bash
  REGEN=1 npx tsx .claude/skills/saju-verify/regression.mjs
  ```
  갱신 후 `git diff reference-cases.json`로 **변경분을 반드시 사람이 검토**한다(무심코 회귀를 묻어버리지 말 것).

## 새 케이스 추가

까다로운 명식(절기 경계, 자시, 음력 윤달, 종격 후보 등)을 만나면 `reference-cases.json`에
`{ input, expect }`를 추가하라. `expect`는 손으로 적지 말고 `REGEN=1`로 엔진이 채우게 한 뒤,
그 八字가 외부 만세력(예: manseryeok 또는 신뢰할 만한 만세력 사이트)과 일치하는지 **사람이 확인**한다.

## 한계

- ②의 baseline은 "현재 엔진 출력"을 동결한 것이라, 엔진과 baseline이 같은 버그를 공유하면 못 잡는다.
  → 그래서 ①(독립 라이브러리)이 八字를 별도 입증하고, 새 케이스는 외부 대조를 거친다.
- 십성·대운·신살 등 파생값은 단일 구현이므로, 규칙 자체의 정당성은 [[myeongri-rules]] 문서가 근거.
