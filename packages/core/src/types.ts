// ─────────────────────────────────────────────────────────────────────────
// Layer 1 — 계산 코어 타입 정의
// 모든 값은 한글로 정규화한다(라이브러리는 한자 출력). 해석 레이어(Layer 2)는
// 이 타입만 입력으로 받는다. 여기엔 어떤 "해석"도 들어가지 않는다 — fact만.
// ─────────────────────────────────────────────────────────────────────────

/** 천간 (10) */
export type Cheongan = '갑' | '을' | '병' | '정' | '무' | '기' | '경' | '신' | '임' | '계';

/** 지지 (12) */
export type Jiji =
  | '자' | '축' | '인' | '묘' | '진' | '사'
  | '오' | '미' | '신' | '유' | '술' | '해';

/** 오행 */
export type Ohaeng = '목' | '화' | '토' | '금' | '수';

/** 음양 */
export type Eumyang = '양' | '음';

/** 십성 (일간 기준 관계). 일간 자신은 십성이 없으므로 null. */
export type Sipseong =
  | '비견' | '겁재' | '식신' | '상관' | '편재'
  | '정재' | '편관' | '정관' | '편인' | '정인';

/** 십이운성 */
export type Sibiunseong =
  | '장생' | '목욕' | '관대' | '건록' | '제왕' | '쇠'
  | '병' | '사' | '묘' | '절' | '태' | '양';

/** 계절 (월지 기준) */
export type Season = '봄' | '여름' | '가을' | '겨울' | '환절기';

/** 사주 4기둥 위치 */
export type PillarPosition = 'year' | 'month' | 'day' | 'hour';

/** 대운 진행 방향 */
export type DaewoonDirection = '순행' | '역행';

export type Gender = 'male' | 'female';
export type CalendarType = 'solar' | 'lunar';

/** 계산 입력 */
export interface ChartInput {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  gender: Gender;
  calendar: CalendarType;
  /** 음력 입력 시 윤달 여부 */
  isLeapMonth?: boolean;
  /**
   * 출생지 경도(동경, °). 진태양시 보정에 사용.
   * 미지정 시 보정 안 함. 한국(서울)은 약 126.98.
   */
  longitude?: number;
  /**
   * 출생지 IANA 타임존(예: 'Asia/Seoul'). 지정 시 출생 시각의 실제 UTC 오프셋으로
   * 유효 표준자오선을 산출 → 한국 역사 표준시(127.5°)·서머타임·해외출생까지 반영.
   * 미지정 시 standardMeridian(기본 135°) 사용.
   */
  timezone?: string;
  /** timezone 미지정 시의 표준자오선(°). 기본 한국 135. */
  standardMeridian?: number;
  /** 진태양시 보정 사용 여부 (기본 true: longitude가 있을 때만 실제 적용) */
  trueSolarTime?: boolean;
  /** 균시차(equation of time) 반영 여부 (기본 true) */
  useEquationOfTime?: boolean;
}

/** 한 기둥(주)의 모든 산출값 */
export interface Pillar {
  position: PillarPosition;
  gan: Cheongan;
  ji: Jiji;
  /** "경오" 형태 */
  ganji: string;
  ganOhaeng: Ohaeng;
  ganEumyang: Eumyang;
  jiOhaeng: Ohaeng;
  jiEumyang: Eumyang;
  /** 지장간(지지 속 숨은 천간), 본기→중기→여기 순 */
  jijanggan: Cheongan[];
  /** 천간의 십성 (일간은 null) */
  ganSipseong: Sipseong | null;
  /** 지장간 각각의 십성 */
  jiSipseong: Sipseong[];
  /** 일간 기준 십이운성 (이 지지에서 일간의 기운 상태) */
  sibiunseong: Sibiunseong;
  /** 납음오행 (예: "노방토") */
  napeum: string;
}

/** 대운 한 구간 (10년 단위) */
export interface Daewoon {
  /** 시작 만나이 */
  startAge: number;
  /** 시작 연도(서기) */
  startYear: number;
  gan: Cheongan;
  ji: Jiji;
  ganji: string;
  ganSipseong: Sipseong;
  jiSipseong: Sipseong;
}

/**
 * 합·충·형·파·해 관계 유형.
 * 관계의 "존재"는 결정론적 사실. 해소·우선순위(탐합망충 등)는 해석(토론)이라 여기 없음.
 */
export type RelationType =
  | '천간합' | '천간충'
  | '육합' | '삼합' | '반합' | '방합'
  | '지지충' | '삼형' | '자형' | '상형' | '파' | '해';

/** 탐지된 관계 하나 */
export interface Relation {
  type: RelationType;
  /** 관여한 기둥 위치 (2~3개) */
  positions: PillarPosition[];
  /** 관여한 글자 (천간 또는 지지) */
  chars: string[];
  /** 합·국이 화(化)하는 오행 (있을 때만) */
  hwa?: Ohaeng;
  /** 부가 명칭 (예: 무은지형) */
  note?: string;
}

/** 탐지된 신살 하나. 산출은 결정론이나 보조 도구이며 경중은 해석 몫. */
export interface Sinsal {
  /** 도화살·역마살·화개살·천을귀인·문창귀인·양인살·괴강살·백호살·원진살·귀문관살 */
  name: string;
  /** 신살이 드러난 기둥 위치 */
  positions: PillarPosition[];
  /** 산출 근거 (예: "일간(경) 기준", "삼합 기준", "일주 기준") */
  basis: string;
}

// ── 격국·용신 "측정층" (결정론적 재료. 판정=격 선택·용신 선정은 토론 몫) ──

export type JijangganRole = '여기' | '중기' | '본기';
export type GangyakBand = '신강' | '신약' | '중화';

/** 월지 지장간 한 글자의 투출(透出) 분석 */
export interface TuchulItem {
  gan: Cheongan;
  role: JijangganRole;
  /** 천간에 투출했는가 */
  exposed: boolean;
  /** 투출한 위치(천간) */
  positions: PillarPosition[];
  /** 일간 기준 십성 */
  sipseong: Sipseong;
}

/** 투출 분석 — 격국 판정의 결정론적 입력(후보까지만, 선택은 토론) */
export interface TuchulAnalysis {
  woljji: Jiji;
  jijanggan: TuchulItem[];
  /** 본기(정기) */
  bongi: Cheongan;
  /** 투출한 지장간 기반 격 후보 */
  candidateGyeok: Array<{ sipseong: Sipseong; via: Cheongan }>;
  /** 투출이 없을 때의 격(본기 십성) */
  fallbackGyeok: Sipseong;
}

/** 강약 신호 — 측정값. band/borderline은 측정이며 최종 판정 아님 */
export interface StrengthAnalysis {
  /** 득령: 월지 본기가 일간을 돕는가(비겁·인성) */
  deukryeong: boolean;
  /** 통근(득지): 일간과 같은 오행 뿌리가 있는 지지 위치 */
  tonggeun: PillarPosition[];
  /** 일간을 돕는 세력(비겁+인성) 가중합 */
  helping: number;
  /** 일간을 빼는/제어하는 세력(식상+재+관) 가중합 */
  draining: number;
  /** helping/(helping+draining), 0..1 */
  ratio: number;
  band: GangyakBand;
  /** 중화 경계(=토론 영역) 여부 */
  borderline: boolean;
}

/** 조후 좌표 — 한난조습 측정. 용신의 결정은 토론 몫 */
export interface JohuAnalysis {
  season: Season;
  /** 온도: -1(한) .. +1(난) */
  temperature: number;
  /** 습도: -1(조) .. +1(습) */
  humidity: number;
  /** 조후 후보(재료, 결정 아님) */
  hint: string;
}

export interface Measurements {
  tuchul: TuchulAnalysis;
  strength: StrengthAnalysis;
  johu: JohuAnalysis;
}

/** 완성된 원국(原局) — Layer 2 이상이 받는 단일 입력 */
export interface SajuChart {
  input: ChartInput;
  /** 보정 적용 후 실제 계산에 쓰인 양력 시각 */
  effectiveSolar: { year: number; month: number; day: number; hour: number; minute: number };
  /** 진태양시 보정량(분). 0이면 미적용 */
  solarCorrectionMinutes: number;
  lunar: { year: number; month: number; day: number; isLeap: boolean };

  /** 일간 = 나 자신 */
  ilgan: Cheongan;
  ilganOhaeng: Ohaeng;
  ilganEumyang: Eumyang;

  pillars: Record<PillarPosition, Pillar>;

  /** 월지 기준 계절 */
  season: Season;
  /** 월지(月支) — 계절·격국·조후의 중심 */
  woljji: Jiji;

  /** 오행 분포(천간 4 + 지지 4 = 기본 8자 기준 개수) */
  ohaengCount: Record<Ohaeng, number>;
  /** 십성 분포(천간 기준, 일간 제외) */
  sipseongCount: Record<Sipseong, number>;

  daewoonDirection: DaewoonDirection;
  daewoon: Daewoon[];

  /** 원국 내 합·충·형·파·해 (사실만; 해소·우선순위는 해석 레이어 몫) */
  relations: Relation[];

  /** 원국 신살 (보조 도구; 경중은 해석 레이어 몫) */
  sinsal: Sinsal[];

  /** 격국·용신 측정층 (결정론적 재료; 격 선택·용신 선정은 토론 몫) */
  measurements: Measurements;
}
