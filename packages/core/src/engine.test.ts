import { describe, it, expect } from 'vitest';
import { computeChart } from './engine';
import { sipseongOf } from './sipseong';
import type { ChartInput } from './types';

const base: ChartInput = {
  year: 1990, month: 5, day: 15, hour: 13, minute: 30,
  gender: 'male', calendar: 'solar',
};

describe('computeChart — 八字 산출', () => {
  it('알려진 케이스(1990-05-15 13:30, 보정없음)의 사주팔자', () => {
    const c = computeChart(base);
    expect(c.pillars.year.ganji).toBe('경오');
    expect(c.pillars.month.ganji).toBe('신사');
    expect(c.pillars.day.ganji).toBe('경진');
    expect(c.pillars.hour.ganji).toBe('계미');
    expect(c.ilgan).toBe('경');
    expect(c.ilganOhaeng).toBe('금');
    expect(c.ilganEumyang).toBe('양');
  });

  it('일간은 십성이 없고(null), 나머지 천간 십성이 라이브러리와 일치', () => {
    const c = computeChart(base);
    expect(c.pillars.day.ganSipseong).toBeNull();
    expect(c.pillars.year.ganSipseong).toBe('비견');  // 경(나) vs 경
    expect(c.pillars.month.ganSipseong).toBe('겁재'); // 경 vs 신
    expect(c.pillars.hour.ganSipseong).toBe('상관');  // 경 vs 계
  });

  it('월지 기준 계절과 오행 분포 합이 8', () => {
    const c = computeChart(base);
    expect(c.woljji).toBe('사');
    expect(c.season).toBe('여름');
    const total = Object.values(c.ohaengCount).reduce((a, b) => a + b, 0);
    expect(total).toBe(8);
  });

  it('대운 방향과 첫 대운', () => {
    const c = computeChart(base);
    // 경(년간)=양 + 남자 → 순행
    expect(c.daewoonDirection).toBe('순행');
    expect(c.daewoon.length).toBeGreaterThan(0);
    expect(c.daewoon[0]!.ganji).toBe('임오'); // 신사 다음 순행
  });
});

describe('sipseongOf — 십성 규칙', () => {
  it('비견/겁재/식신/상관/편재/정재/편관/정관/편인/정인', () => {
    // 일간 갑(목·양) 기준
    expect(sipseongOf('갑', '갑')).toBe('비견'); // 목 같음·양양
    expect(sipseongOf('갑', '을')).toBe('겁재'); // 목 같음·양음
    expect(sipseongOf('갑', '병')).toBe('식신'); // 목생화·양양
    expect(sipseongOf('갑', '정')).toBe('상관'); // 목생화·양음
    expect(sipseongOf('갑', '무')).toBe('편재'); // 목극토·양양
    expect(sipseongOf('갑', '기')).toBe('정재'); // 목극토·양음
    expect(sipseongOf('갑', '경')).toBe('편관'); // 금극목·양양
    expect(sipseongOf('갑', '신')).toBe('정관'); // 금극목·양음
    expect(sipseongOf('갑', '임')).toBe('편인'); // 수생목·양양
    expect(sipseongOf('갑', '계')).toBe('정인'); // 수생목·양음
  });
});

describe('진태양시 보정', () => {
  it('서울 경도(126.98)는 약 -32분 보정', () => {
    const c = computeChart({ ...base, longitude: 126.98 });
    // 경도차 (126.98-135)*4 = -32.08분 + 균시차(5월 약 +3.6분) ≈ -28~-29분
    expect(c.solarCorrectionMinutes).toBeLessThan(-20);
    expect(c.solarCorrectionMinutes).toBeGreaterThan(-40);
  });

  it('longitude 미지정 시 보정 0', () => {
    const c = computeChart(base);
    expect(c.solarCorrectionMinutes).toBe(0);
  });

  it('1990 현대(+9)는 timezone 유무가 사실상 동일 (둘 다 135° 기준)', () => {
    const withTz = computeChart({ ...base, longitude: 126.98, timezone: 'Asia/Seoul' });
    const noTz = computeChart({ ...base, longitude: 126.98 });
    expect(Math.abs(withTz.solarCorrectionMinutes - noTz.solarCorrectionMinutes)).toBeLessThanOrEqual(1);
  });

  it('1955 여름은 서머타임(+9:30)이 반영돼 timezone 보정이 ~30분 더 음수', () => {
    const common = { year: 1955, month: 6, day: 15, hour: 12, minute: 0, gender: 'male', calendar: 'solar', longitude: 126.98 } as const;
    const withTz = computeChart({ ...common, timezone: 'Asia/Seoul' }); // 유효 142.5°
    const noTz = computeChart(common); // 기본 135°
    // (126.98-142.5)*4 = -62  vs  (126.98-135)*4 = -32  → 약 -30분 차이
    expect(withTz.solarCorrectionMinutes).toBeLessThan(noTz.solarCorrectionMinutes - 25);
  });
});
