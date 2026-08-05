// ─────────────────────────────────────────────────────────────────────────
// 리포트 마크다운 → 스타일 PDF (HeadlessChrome --print-to-pdf).
//   사용: node apps/batch/md2pdf.mjs out/people/p01-홍길동.md out/pdf/p01-홍길동.pdf
//   변환: marked(GFM) → HTML(한글 인쇄용 CSS) → Chrome headless print.
//   Chrome 경로는 CHROME_PATH 환경변수로 지정할 수 있다(미지정 시 자동 탐색).
// ─────────────────────────────────────────────────────────────────────────

import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { marked } from 'marked';

// macOS / Linux / WSL에서 흔한 설치 경로. 앞에서부터 처음 존재하는 것을 쓴다.
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
  '/mnt/c/Program Files/Google/Chrome/Application/chrome.exe',
].filter(Boolean);

const CHROME = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!CHROME) {
  console.error(
    'Chrome을 찾지 못했다. CHROME_PATH 환경변수로 실행 파일 경로를 지정하라.\n' +
      '  탐색한 경로:\n' + CHROME_CANDIDATES.map((p) => `    ${p}`).join('\n'),
  );
  process.exit(1);
}

const [, , mdPath, pdfPath] = process.argv;
if (!mdPath || !pdfPath) {
  console.error('usage: node md2pdf.mjs <in.md> <out.pdf>');
  process.exit(1);
}

marked.setOptions({ gfm: true, breaks: false });
const body = marked.parse(readFileSync(mdPath, 'utf8'));

const html = `<!doctype html><html lang="ko"><head><meta charset="utf-8">
<style>
  @page { size: A4; margin: 16mm 15mm 18mm; }
  * { box-sizing: border-box; }
  html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body {
    font-family: "Apple SD Gothic Neo", "Pretendard", "Noto Sans KR", -apple-system, sans-serif;
    font-size: 10.5pt; line-height: 1.72; color: #1f2328; margin: 0;
    word-break: keep-all; overflow-wrap: anywhere;
  }
  h1 { font-size: 21pt; font-weight: 800; letter-spacing: -.02em; margin: 0 0 .2em;
       color: #6d28d9; border-bottom: 3px solid #ede9fe; padding-bottom: .35em; }
  h2 { font-size: 14.5pt; font-weight: 800; letter-spacing: -.01em;
       margin: 1.7em 0 .6em; padding: .3em .6em; color: #4c1d95;
       background: linear-gradient(90deg,#f5f3ff,#faf5ff 60%,transparent);
       border-left: 5px solid #8b5cf6; border-radius: 3px; }
  h3 { font-size: 12.5pt; font-weight: 700; margin: 1.1em 0 .4em; color: #5b21b6; }
  p { margin: .55em 0; }
  strong { color: #111; font-weight: 700; }
  a { color: inherit; text-decoration: none; }
  hr { border: 0; border-top: 1px dashed #d4d4d8; margin: 1.5em 0; }
  blockquote {
    margin: .9em 0; padding: .7em 1em; background: #fafaf9;
    border-left: 4px solid #c4b5fd; border-radius: 4px; color: #44403c;
  }
  blockquote h3 { margin: .1em 0 .25em; color: #6d28d9; }
  blockquote p { margin: .3em 0; }
  code { font-family: "SF Mono","D2Coding",ui-monospace,monospace; font-size: 9pt;
         background: #f1f0ef; padding: .08em .38em; border-radius: 4px; color: #9333ea; }
  pre { background: #1e1b2e; color: #e9e6f5; padding: 1em 1.15em; border-radius: 8px;
        overflow: hidden; line-height: 1.5; page-break-inside: avoid; }
  pre code { background: none; color: inherit; font-size: 8.6pt; padding: 0;
             white-space: pre-wrap; display: block; }
  table { border-collapse: collapse; width: 100%; margin: .8em 0; font-size: 9.6pt;
          page-break-inside: avoid; }
  th { background: #f5f3ff; color: #4c1d95; font-weight: 700; text-align: left; }
  th, td { border: 1px solid #e4e0f0; padding: .42em .6em; vertical-align: top; }
  tr:nth-child(even) td { background: #fbfaff; }
  ul, ol { margin: .5em 0; padding-left: 1.4em; }
  li { margin: .28em 0; }
  h2, h3 { page-break-after: avoid; }
</style></head><body>
${body}
</body></html>`;

mkdirSync(dirname(pdfPath), { recursive: true });
// ⚠ 임시 HTML은 반드시 ASCII 경로(os tmp)에 둔다 — 출력 PDF 이름에 한글이 있으면
//   같은 폴더의 file:// URL을 HeadlessChrome가 못 읽어 1쪽 빈 PDF가 나온다.
const htmlPath = join(tmpdir(), `md2pdf-${process.pid}.html`);
writeFileSync(htmlPath, html);

try {
  execFileSync(CHROME, [
    '--headless=new',
    '--disable-gpu',
    '--no-pdf-header-footer',
    `--print-to-pdf=${pdfPath}`,
    'file://' + htmlPath,
  ], { stdio: 'ignore' });
} finally {
  rmSync(htmlPath, { force: true });
}

console.log(`✓ ${pdfPath}`);
