// 한자(lunar-typescript 출력) → 한글 변환기. engine·luck 등에서 공용.
import type { Cheongan, Jiji, Sibiunseong } from './types';
import { HANJA_TO_CHEONGAN, HANJA_TO_JIJI, HANJA_TO_SIBIUNSEONG, HANJA_TO_NAPEUM } from './constants';

export function gan(hanja: string): Cheongan {
  const v = HANJA_TO_CHEONGAN[hanja];
  if (!v) throw new Error(`알 수 없는 천간: ${hanja}`);
  return v;
}
export function ji(hanja: string): Jiji {
  const v = HANJA_TO_JIJI[hanja];
  if (!v) throw new Error(`알 수 없는 지지: ${hanja}`);
  return v;
}
export function napeum(hanja: string): string {
  return HANJA_TO_NAPEUM[hanja] ?? hanja;
}
export function sibiunseong(hanja: string): Sibiunseong {
  const v = HANJA_TO_SIBIUNSEONG[hanja];
  if (!v) throw new Error(`알 수 없는 십이운성: ${hanja}`);
  return v;
}
