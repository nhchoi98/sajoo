import { describe, it, expect } from 'vitest';
import { analyzeSinsal } from './sinsal';
import { computeChart } from './engine';
import type { PillarPosition } from './types';

function sinsal(gans: [string, string, string, string], jis: [string, string, string, string]) {
  const P: PillarPosition[] = ['year', 'month', 'day', 'hour'];
  const g = Object.fromEntries(P.map((p, i) => [p, gans[i]])) as Record<PillarPosition, string>;
  const j = Object.fromEntries(P.map((p, i) => [p, jis[i]])) as Record<PillarPosition, string>;
  return analyzeSinsal(g, j);
}
const names = (rs: ReturnType<typeof analyzeSinsal>) => rs.map((r) => r.name);

describe('일간 기반 신살', () => {
  it('일간 갑: 천을귀인(축/미)·문창(사)·양인(묘)', () => {
    // 지지에 미(천을)·사(문창)·묘(양인) 배치, 일간 갑
    const r = sinsal(['갑', '갑', '갑', '갑'], ['미', '사', '진', '묘']);
    expect(names(r)).toContain('천을귀인');
    expect(names(r)).toContain('문창귀인');
    expect(names(r)).toContain('양인살');
  });
});

describe('삼합 기반 신살', () => {
  it('일지 신(신자진): 도화 유, 역마 인, 화개 진', () => {
    const r = sinsal(['갑', '을', '병', '정'], ['유', '인', '신', '진']);
    // 일지 신 기준 → 유(도화), 인(역마), 진(화개) 모두 존재
    expect(names(r)).toContain('도화살');
    expect(names(r)).toContain('역마살');
    expect(names(r)).toContain('화개살');
  });
});

describe('일주/간지 기반', () => {
  it('경진 일주 = 괴강살', () => {
    expect(names(sinsal(['갑', '을', '경', '정'], ['자', '축', '진', '오']))).toContain('괴강살');
  });
  it('갑진 = 백호살', () => {
    expect(names(sinsal(['갑', '을', '병', '정'], ['진', '축', '오', '해']))).toContain('백호살');
  });
});

describe('지지 쌍 신살', () => {
  it('자+미 = 원진살, 자+유 = 귀문관살', () => {
    expect(names(sinsal(['갑', '을', '병', '정'], ['자', '미', '인', '신']))).toContain('원진살');
    expect(names(sinsal(['갑', '을', '병', '정'], ['자', '유', '인', '신']))).toContain('귀문관살');
  });
});

describe('실제 명식 (1990-05-15 13:30)', () => {
  it('경오 신사 경진 계미: 천을귀인·화개살·괴강살', () => {
    const c = computeChart({ year: 1990, month: 5, day: 15, hour: 13, minute: 30, gender: 'male', calendar: 'solar' });
    const ns = c.sinsal.map((s) => s.name);
    expect(ns).toContain('천을귀인'); // 미(시지)
    expect(ns).toContain('화개살');   // 일지 진
    expect(ns).toContain('괴강살');   // 경진 일주
  });
});
