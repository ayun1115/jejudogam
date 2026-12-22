// 앱의 규칙 숫자를 한곳에 모아둔 파일이에요.
// 숫자를 바꾸고 싶으면 여기만 고치면 앱 전체에 반영돼요.

/** 실제 돌하르방에서 이 거리(m) 안이면 수집 성공 */
export const CAPTURE_RADIUS_M = 50;

/** 못 찾은 돌하르방의 "대략적인 구역" 반지름의 최소·최대 (m). 위치를 바로 알 수 없게 넓게 잡아요. */
export const HINT_RADIUS_MIN_M = 1500;
export const HINT_RADIUS_MAX_M = 2500;

/**
 * 원의 중심을 실제 위치에서 얼마나 옮길지 (반지름 대비 최대 비율).
 * 1보다 작아야 실제 돌하르방이 항상 원 안에 들어가요.
 */
export const HINT_MAX_OFFSET_RATIO = 0.7;

/** 한 사용자가 하루에 보낼 수 있는 제보 수 */
export const REPORT_LIMIT_PER_DAY = 3;

/** 이 거리(m) 안에 돌하르방이나 대기 중인 제보가 있으면 "중복 의심" */
export const REPORT_DUPLICATE_RADIUS_M = 30;

/** 제보 좌표를 저장할 때 남기는 소수점 자리 수 (4자리 ≈ 10m) */
export const REPORT_COORD_DECIMALS = 4;

/** 제보: GPS 정확도(오차 반경, m)가 이보다 나쁘면 다시 받아요 */
export const REPORT_MAX_ACCURACY_M = 50;

/** 제보 글자 수 */
export const REPORT_NAME_MAX = 30;
export const REPORT_TEXT_MAX = 500;

/** 개인정보 안내에 보여줄 문의처 (예: 이메일). 비워두면 "아직 정하지 않았어요"라고 나와요. */
export const CONTACT = "";

/** 닉네임 글자 수 */
export const NICKNAME_MIN = 2;
export const NICKNAME_MAX = 12;

/** 업로드 전 사진을 줄일 때 긴 변의 최대 픽셀 */
export const PHOTO_MAX_EDGE_PX = 1600;

/** 위치 인증: GPS 정확도(오차 반경, m)가 이보다 나쁘면 등록을 막아요 */
export const CAPTURE_MAX_ACCURACY_M = 40;

/** 위치 인증: 카메라를 연 뒤 이 시간(초) 안에 찍어서 올려야 해요 (1회용 토큰 유효 시간) */
export const CAPTURE_TOKEN_TTL_S = 180;

/** 위치 인증: 촬영 순간의 GPS 기록이 이 시간(초)보다 오래되면 다시 받아요 */
export const CAPTURE_GPS_MAX_AGE_S = 30;

/** 별명 글자 수 (내 도감에서만 보이는 이름) */
export const ALIAS_MIN = 1;
export const ALIAS_MAX = 20;

/** 내 사진을 볼 수 있는 임시 주소의 유효 시간 (초) */
export const PHOTO_URL_TTL_S = 3600;
