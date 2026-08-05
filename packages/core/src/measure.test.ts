import { describe, it, expect } from 'vitest';
import { computeChart } from './engine';
import type { ChartInput } from './types';

const base: ChartInput = { year: 1990, month: 5, day: 15, hour: 13, minute: 30, gender: 'male', calendar: 'solar' };

describe('투출 분석', () => {
  it('월지(사)의 지장간과 본기·격 후보를 산출', () => {
    const m = computeChart(base).measurements.tuchul;
    expect(m.woljji).toBe('사');
    // 사화 지장간 [무,경,병], 본기 병
    expect(m.bongi).toBe('병');
    expect(m.jijanggan.map((x) => x.gan)).toEqual(['무', '경', '병']);
    expect(m.jijanggan.map((x) => x.role)).toEqual(['여기', '중기', '본기']);
    // fallback 격 = 본기 병의 십성 (경 일간 기준 병 = 편관)
    expect(m.fallbackGyeok).toBe('편관');
  });
});

describe('강약 신호', () => {
  it('helping/draining/ratio/band/통근을 측정 (판정 아님)', () => {
    const s = computeChart(base).measurements.strength;
    expect(s.helping + s.draining).toBeGreaterThan(0);
    expect(s.ratio).toBeGreaterThanOrEqual(0);
    expect(s.ratio).toBeLessThanOrEqual(1);
    expect(['신강', '신약', '중화']).toContain(s.band);
    // 경금 일간, 진토·미토 인성 통근 존재
    expect(s.tonggeun.length).toBeGreaterThan(0);
    expect(typeof s.deukryeong).toBe('boolean');
  });
});

describe('조후 좌표', () => {
  it('여름생은 온도가 양(暖)으로 기운다', () => {
    const j = computeChart(base).measurements.johu;
    expect(j.season).toBe('여름');
    expect(j.temperature).toBeGreaterThan(0);
    expect(j.hint).toContain('재료');
  });
  it('겨울생은 온도가 음(寒)으로 기운다', () => {
    const j = computeChart({ ...base, month: 1, day: 5 }).measurements.johu;
    expect(j.temperature).toBeLessThan(0);
  });
});
