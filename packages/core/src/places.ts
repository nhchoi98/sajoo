// 출생지 테이블 — 도시 선택 → 경도 + IANA 타임존.
// FE 드롭다운과 서버가 공유. 경도는 시청/중심부 근사치(°E, 서경은 음수).
import type { ChartInput } from './types';

export interface Place {
  id: string;
  name: string;
  /** 동경 °, 서경은 음수 */
  longitude: number;
  /** IANA 타임존 */
  timezone: string;
}

export const PLACES: readonly Place[] = [
  // 국내
  { id: 'seoul', name: '서울', longitude: 126.98, timezone: 'Asia/Seoul' },
  { id: 'busan', name: '부산', longitude: 129.08, timezone: 'Asia/Seoul' },
  { id: 'incheon', name: '인천', longitude: 126.71, timezone: 'Asia/Seoul' },
  { id: 'daegu', name: '대구', longitude: 128.6, timezone: 'Asia/Seoul' },
  { id: 'daejeon', name: '대전', longitude: 127.38, timezone: 'Asia/Seoul' },
  { id: 'gwangju', name: '광주', longitude: 126.85, timezone: 'Asia/Seoul' },
  { id: 'ulsan', name: '울산', longitude: 129.31, timezone: 'Asia/Seoul' },
  { id: 'jeju', name: '제주', longitude: 126.53, timezone: 'Asia/Seoul' },
  // 해외(예시)
  { id: 'tokyo', name: '도쿄', longitude: 139.69, timezone: 'Asia/Tokyo' },
  { id: 'beijing', name: '베이징', longitude: 116.4, timezone: 'Asia/Shanghai' },
  { id: 'newyork', name: '뉴욕', longitude: -74.01, timezone: 'America/New_York' },
  { id: 'la', name: '로스앤젤레스', longitude: -118.24, timezone: 'America/Los_Angeles' },
];

export function placeById(id: string): Place | undefined {
  return PLACES.find((p) => p.id === id);
}

/** 도시를 ChartInput의 위치 필드로 변환 */
export function placeToInput(p: Place): Pick<ChartInput, 'longitude' | 'timezone'> {
  return { longitude: p.longitude, timezone: p.timezone };
}
