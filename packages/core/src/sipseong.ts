// ─────────────────────────────────────────────────────────────────────────
// 십성(十星) 계산 — 일간(나) 기준 다른 천간과의 관계.
// 라이브러리가 원국 8자엔 십성을 직접 주지만, 대운·세운엔 안 주므로
// 우리가 동일 규칙으로 직접 산출한다(원국은 라이브러리와 교차검증 가능).
// ─────────────────────────────────────────────────────────────────────────

import type { Cheongan, Ohaeng, Sipseong } from './types';
import { CHEONGAN_OHAENG, CHEONGAN_EUMYANG, OHAENG_SAENG, OHAENG_GEUK } from './constants';

/**
 * 일간 기준 대상 천간의 십성.
 * - 같은 오행: 음양 같으면 비견, 다르면 겁재
 * - 일간이 生(식상): 같으면 식신, 다르면 상관
 * - 일간이 克(재성): 같으면 편재, 다르면 정재
 * - 대상이 일간을 克(관성): 같으면 편관, 다르면 정관
 * - 대상이 일간을 生(인성): 같으면 편인, 다르면 정인
 */
export function sipseongOf(ilgan: Cheongan, target: Cheongan): Sipseong {
  const me = CHEONGAN_OHAENG[ilgan];
  const it = CHEONGAN_OHAENG[target];
  const sameEum = CHEONGAN_EUMYANG[ilgan] === CHEONGAN_EUMYANG[target];

  if (me === it) return sameEum ? '비견' : '겁재';
  if (OHAENG_SAENG[me] === it) return sameEum ? '식신' : '상관';
  if (OHAENG_GEUK[me] === it) return sameEum ? '편재' : '정재';
  if (OHAENG_GEUK[it] === me) return sameEum ? '편관' : '정관';
  // 남은 경우: it生me (인성)
  return sameEum ? '편인' : '정인';
}

/** 오행 그룹으로서의 십성 분류 (해석 레이어에서 자주 쓰는 묶음) */
export function sipseongGroup(s: Sipseong): '비겁' | '식상' | '재성' | '관성' | '인성' {
  switch (s) {
    case '비견':
    case '겁재':
      return '비겁';
    case '식신':
    case '상관':
      return '식상';
    case '편재':
    case '정재':
      return '재성';
    case '편관':
    case '정관':
      return '관성';
    case '편인':
    case '정인':
      return '인성';
  }
}

/** 오행 헬퍼: a가 b를 생하는가 */
export function saengs(a: Ohaeng, b: Ohaeng): boolean {
  return OHAENG_SAENG[a] === b;
}
/** 오행 헬퍼: a가 b를 극하는가 */
export function geuks(a: Ohaeng, b: Ohaeng): boolean {
  return OHAENG_GEUK[a] === b;
}
