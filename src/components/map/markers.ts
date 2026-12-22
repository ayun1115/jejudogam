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

/** 입체 하르방을 누르는 자리. 버튼이 하르방 전체를 덮고, 찾은 곳은 머리 위에 내 사진이 떠요. */
export function overheadElement(t: MapTarget, onClick: () => void) {
  const element = targetElement(t, onClick);
  element.classList.replace("items-center", "items-start");
  element.querySelector(".size-12")?.classList.replace("size-12", "size-10");
  // 못 찾은 곳의 "?"는 입체 모형에 들어 있어요
  if (!t.found) element.replaceChildren();
  return {
    element,
    onHeight: (px: number) => (element.style.height = `${Math.round(t.found ? px + 44 : px * 1.53)}px`),
  };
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

/**
 * 나: 거리에서는 입체 탐험가가 서 있어서 "나" 말풍선을 잠깐만 띄우고,
 * 멀리서 보면 탐험가가 안 보이니 말풍선이 계속 떠서 자리를 가리켜요.
 */
export function meElement() {
  const element = document.createElement("div");
  element.setAttribute("role", "img");
  element.setAttribute("aria-label", "내 위치");
  element.dataset.testid = "me-marker";
  element.className = "pointer-events-none z-2 flex h-14 w-12 flex-col items-center drop-shadow-md";
  const bubble = document.createElement("span");
  bubble.className = "me-bubble flex flex-col items-center transition-opacity duration-500";
  const label = document.createElement("span");
  label.className = "rounded-full border-2 border-surface bg-me-deep px-3 py-0.5 text-label font-extrabold text-surface";
  label.textContent = "나";
  const tail = document.createElement("span");
  tail.className = "-mt-0.5 h-2 w-3 bg-me-deep";
  tail.style.clipPath = "polygon(0 0, 100% 0, 50% 100%)";
  bubble.append(label, tail);
  element.append(bubble);

  let greeted = false;
  const show = (far: boolean) => bubble.classList.toggle("opacity-0", greeted && !far);
  let isFar = true;
  window.setTimeout(() => {
    greeted = true;
    show(isFar);
  }, 7000);
  return {
    element,
    /** 탐험가의 키(px). 멀어서 안 보이면 null */
    onHeight: (px: number | null) => {
      isFar = px === null;
      element.style.height = px === null ? "" : `${Math.round(px) + 38}px`;
      show(isFar);
    },
  };
}
