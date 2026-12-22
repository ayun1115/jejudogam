// 지도 위에 올리는 표시 (?, 내 사진, 나). 글자는 textContent 로만 넣어서 안전해요.
import type { MapTarget } from "@/lib/map-targets";

const MASK = "url(/brand/harubang-mask.png) center / 100% 100% no-repeat";

/** 지도를 축소하면 함께 작아져요. 누르는 자리(44px)는 그대로예요. */
function shrinkable(el: HTMLElement, origin = "center") {
  el.style.scale = "var(--pin-scale, 1)";
  el.style.transformOrigin = origin;
  return el;
}

function silhouette(className: string) {
  const el = document.createElement("span");
  el.className = className;
  el.style.mask = MASK;
  el.style.setProperty("-webkit-mask", MASK);
  return el;
}

export function targetElement(t: MapTarget, onClick: () => void): HTMLElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tap flex items-center justify-center";
  button.setAttribute("aria-label", t.found ? `${t.no}번 ${t.name}, 찾은 곳` : `${t.no}번, 아직 못 찾은 곳`);
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });

  if (!t.found) {
    const body = silhouette("flex h-[46px] w-7 items-start justify-center bg-text-soft pt-[11px] opacity-85");
    const q = document.createElement("span");
    q.className = "pin-label text-label font-extrabold leading-none text-surface";
    q.textContent = "?";
    body.append(q);
    button.append(shrinkable(body));
    return button;
  }

  // 겹치면 찾은 곳이 위로 와요
  button.classList.add("z-1");
  // 찾은 곳: 내 사진 썸네일. 사진을 못 불러오면 실루엣으로 바꿔요.
  const pin = document.createElement("span");
  pin.className =
    "flex size-12 items-center justify-center overflow-hidden rounded-full border-[3px] border-persimmon bg-surface shadow-lift";
  const fallback = () => pin.replaceChildren(silhouette("h-8 w-5 bg-basalt"));
  if (t.photoUrl) {
    const img = document.createElement("img");
    img.src = t.photoUrl;
    img.alt = "";
    img.className = "h-full w-full object-cover";
    img.addEventListener("error", fallback);
    pin.append(img);
  } else fallback();
  button.append(shrinkable(pin));
  return button;
}

/** 입체 하르방의 머리 위 표시. 버튼이 하르방 몸 전체를 덮어서 몸을 눌러도 돼요. */
export function overheadElement(t: MapTarget, onClick: () => void) {
  const element = targetElement(t, onClick);
  element.classList.replace("items-center", "items-start");
  if (!t.found) {
    const bubble = document.createElement("span");
    bubble.className =
      "flex size-7 items-center justify-center rounded-full bg-surface text-label font-extrabold text-basalt shadow-lift";
    bubble.textContent = "?";
    element.replaceChildren(bubble);
  }
  const gap = t.found ? 52 : 32;
  return { element, onHeight: (px: number) => (element.style.height = `${Math.round(px) + gap}px`) };
}

/** 여러 곳을 묶은 숫자. 모두 찾은 묶음만 주황 테두리예요. */
export function groupElement(targets: readonly MapTarget[], onClick: () => void): HTMLElement {
  const found = targets.filter((t) => t.found).length;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "tap z-1 flex items-center justify-center";
  button.setAttribute("aria-label", `돌하르방 ${targets.length}곳 묶음, 찾은 곳 ${found}곳. 눌러서 펼치기`);
  button.addEventListener("click", (e) => {
    e.stopPropagation();
    onClick();
  });
  const badge = document.createElement("span");
  badge.className = `flex size-8 items-center justify-center rounded-full border-2 bg-basalt text-label font-extrabold text-ivory shadow-lift ${
    found === targets.length ? "border-persimmon" : "border-surface"
  }`;
  badge.textContent = String(targets.length);
  button.append(badge);
  return button;
}

/** 나: 바닥의 둥근 판(보는 방향 화살표)과 그 위에 선 하르방 */
export function meElements() {
  const ground = document.createElement("div");
  ground.className = "pointer-events-none";
  const disc = document.createElement("div");
  disc.className = "relative size-16 rounded-full border-2 border-surface bg-basalt/20";
  const arrow = document.createElement("span");
  arrow.className = "absolute -top-1 left-1/2 hidden size-4 -translate-x-1/2 -translate-y-1/2 bg-basalt";
  arrow.style.clipPath = "polygon(50% 0, 100% 100%, 50% 75%, 0 100%)";
  disc.append(arrow);
  ground.append(shrinkable(disc));

  const body = document.createElement("div");
  body.setAttribute("role", "img");
  body.setAttribute("aria-label", "내 위치");
  body.dataset.testid = "me-marker";
  body.className = "pointer-events-none z-2 drop-shadow-md";
  // 거리에서는 입체 하르방이 대신 서 있어서 납작한 그림을 숨겨요
  body.append(shrinkable(silhouette("flat-me block h-[52px] w-8 bg-basalt"), "bottom"));
  return { ground, arrow, body };
}
