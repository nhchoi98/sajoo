import { describe, it, expect } from 'vitest';
import { seunOf, wolunOf, seunRange } from './luck';

describe('세운(歲運)', () => {
  it('2024년 세운 = 갑진', () => {
    const s = seunOf('경', 2024);
    expect(s.ganji).toBe('갑진');
    expect(s.year).toBe(2024);
  });
  it('일간 기준 십성이 붙는다 (일간 경 + 갑진 → 갑=편재)', () => {
    const s = seunOf('경', 2024);
    expect(s.ganSipseong).toBe('편재'); // 경(금)이 극하는 갑(목), 양양 → 편재
  });
  it('60갑자 주기: 1984·2044 모두 갑자', () => {
    expect(seunOf('갑', 1984).ganji).toBe('갑자');
    expect(seunOf('갑', 2044).ganji).toBe('갑자');
  });
});

describe('월운(月運)', () => {
  it('특정 월의 월주를 반환', () => {
    const w = wolunOf('경', 2024, 6, 15);
    expect(w.ganji.length).toBe(2);
    expect(w.year).toBe(2024);
    expect(w.month).toBe(6);
  });
});

describe('seunRange', () => {
  it('연속 세운 나열', () => {
    const rs = seunRange('갑', 2020, 2024);
    expect(rs.map((r) => r.year)).toEqual([2020, 2021, 2022, 2023, 2024]);
    expect(rs[4]!.ganji).toBe('갑진');
  });
});
