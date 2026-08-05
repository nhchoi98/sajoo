import { describe, it, expect } from 'vitest';
import { analyzeRelations } from './relations';
import type { PillarPosition } from './types';

function rel(gans: [string, string, string, string], jis: [string, string, string, string]) {
  const P: PillarPosition[] = ['year', 'month', 'day', 'hour'];
  const g = Object.fromEntries(P.map((p, i) => [p, gans[i]])) as Record<PillarPosition, string>;
  const j = Object.fromEntries(P.map((p, i) => [p, jis[i]])) as Record<PillarPosition, string>;
  return analyzeRelations(g, j);
}
const types = (rs: ReturnType<typeof analyzeRelations>) => rs.map((r) => r.type);

describe('천간 관계', () => {
  it('갑+기 = 천간합(토), 갑+경 = 천간충', () => {
    const r = rel(['갑', '기', '갑', '경'], ['자', '축', '인', '묘']);
    const hap = r.find((x) => x.type === '천간합');
    expect(hap?.hwa).toBe('토');
    expect(types(r)).toContain('천간충');
  });
});

describe('지지 합', () => {
  it('자+축 = 육합(토)', () => {
    const r = rel(['갑', '을', '병', '정'], ['자', '축', '오', '오']);
    expect(r.find((x) => x.type === '육합')?.hwa).toBe('토');
  });
  it('신자진 = 삼합 수국 (반합 중복 없음)', () => {
    const r = rel(['갑', '을', '병', '정'], ['신', '자', '진', '오']);
    const sam = r.filter((x) => x.type === '삼합');
    expect(sam.length).toBe(1);
    expect(sam[0]!.hwa).toBe('수');
    expect(types(r)).not.toContain('반합'); // 완전 삼합이면 반합 미보고
  });
  it('신자(왕지 포함) = 반합 수', () => {
    const r = rel(['갑', '을', '병', '정'], ['신', '자', '인', '묘']);
    const ban = r.find((x) => x.type === '반합');
    expect(ban?.hwa).toBe('수');
  });
  it('인묘진 = 방합 목', () => {
    const r = rel(['갑', '을', '병', '정'], ['인', '묘', '진', '오']);
    expect(r.find((x) => x.type === '방합')?.hwa).toBe('목');
  });
});

describe('충형파해', () => {
  it('자+오 = 지지충', () => {
    expect(types(rel(['갑', '을', '병', '정'], ['자', '오', '인', '신']))).toContain('지지충');
  });
  it('인사신 = 삼형(무은지형)', () => {
    const r = rel(['갑', '을', '병', '정'], ['인', '사', '신', '축']);
    expect(r.find((x) => x.type === '삼형')?.note).toBe('무은지형');
  });
  it('진+진 = 자형, 자+묘 = 상형', () => {
    expect(types(rel(['갑', '을', '병', '정'], ['진', '진', '오', '미']))).toContain('자형');
    expect(types(rel(['갑', '을', '병', '정'], ['자', '묘', '인', '신']))).toContain('상형');
  });
  it('자+유 = 파, 자+미 = 해', () => {
    expect(types(rel(['갑', '을', '병', '정'], ['자', '유', '인', '신']))).toContain('파');
    expect(types(rel(['갑', '을', '병', '정'], ['자', '미', '인', '신']))).toContain('해');
  });
});

describe('관계 없음', () => {
  it('무관한 조합은 빈 배열에 가깝다', () => {
    // 갑자 갑자류 회피, 관계 적은 조합
    const r = rel(['갑', '갑', '갑', '갑'], ['자', '자', '자', '자']);
    // 같은 글자만: 자는 자형 대상 아님 → 천간/지지 관계 없음
    expect(r.length).toBe(0);
  });
});
