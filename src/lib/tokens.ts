// CSS를 쓸 수 없는 곳(앱 정보 manifest, 아이콘 이미지 생성)에서 쓰는 색 이름.
// 값은 src/app/globals.css 의 @theme 과 반드시 같게 유지해요.
export const colors = {
  ivory: "#F5F3EF",
  surface: "#FFFFFF",
  muted: "#ECE9E2",
  line: "#D9D6CE",
  textSoft: "#656A6F",
  text: "#454B52",
  basalt: "#2B3136",
  persimmon: "#D56F49",
  persimmonDeep: "#A94C27",
  persimmonSoft: "#F8E3D6",
  error: "#A33B30",
  me: "#2F7DB8",
  meDeep: "#1F5784",
} as const;

export const brand = {
  name: "제주도감",
  slogan: "제주도 감? 제주 또 감!",
  greeting: "혼저옵서예",
  greetingSub: "하르방 보레 감수다",
} as const;
