---
description: 리포트 마크다운 → 인쇄용 PDF 변환 (Chrome headless)
argument-hint: <md 경로|all|group>
allowed-tools: Bash(node:*), Bash(ls:*), Bash(mkdir:*), Read
---

작성된 리포트를 배포용 PDF로 굽는다. 대상: `$ARGUMENTS`

## 1. 대상 선정

| `$ARGUMENTS` | 대상 |
|---|---|
| 경로 | 그 파일 하나 |
| `all` 또는 비었음 | `out/people/*.md` 전부 + `out/group.md` |
| `group` | `out/group.md` 만 |

```bash
ls out/people/*.md out/group.md 2>/dev/null
```

대상이 하나도 없으면 `/saju-report` 또는 `/saju-group`을 먼저 돌리라고 안내하고 멈춘다.

## 2. 변환

```bash
mkdir -p out/pdf
node apps/batch/md2pdf.mjs <in.md> out/pdf/<같은 이름>.pdf
```

여러 개면 하나씩 순차로 돌린다. 출력 파일명은 입력의 basename을 그대로 쓴다
(`out/people/p01-홍길동.md` → `out/pdf/p01-홍길동.pdf`).

## 3. 문제 해결

- **`Chrome을 찾지 못했다`** — `CHROME_PATH` 환경변수로 실행 파일 경로를 지정한다. 스크립트가 탐색한 경로 목록을 그대로 보여주고 어느 것을 쓸지 물어라
- **`Cannot find module 'marked'`** — `npm install`을 먼저 돌린다
- **1쪽짜리 빈 PDF** — 한글 경로 문제다. 스크립트가 임시 HTML을 ASCII 경로에 두도록 이미 처리되어 있으니, 이 증상이 나오면 md2pdf.mjs의 `htmlPath` 로직을 확인하라

## 4. 보고

생성된 PDF 목록과 파일 크기를 보여준다. 0바이트이거나 비정상적으로 작은(<20KB) 파일이 있으면
변환 실패로 간주하고 그대로 보고하라 — 성공했다고 요약하지 마라.

> ⚠ PDF 파일명에는 실명이 들어간다. `out/`은 gitignore 대상이다. 커밋하거나 외부로 공유하기 전에 대상자 동의를 확인하라.
