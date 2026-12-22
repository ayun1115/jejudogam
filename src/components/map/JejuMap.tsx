"use client";

// 3D 지도: 내가 가운데, 보는 방향으로 지도가 돌아요.
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as MapLibreMap, Marker, StyleSpecification } from "maplibre-gl";
import { useCallback, useEffect, useImperativeHandle, useRef, type Ref, type RefObject } from "react";
import { destinationPoint, distanceMeters, type LatLng } from "@/lib/geo";
import { shortestTurn } from "@/lib/heading";
import {
  FOLLOW_PITCH,
  FOLLOW_ZOOM,
  GROUP_MAX_ZOOM,
  JEJU_CENTER,
  JEJU_ZOOM,
  MAP_STYLE_URL,
  MAP_TIMEOUT_MS,
  PIN_LABEL_MIN_SCALE,
  pinScale,
} from "@/lib/map-config";
import { groupTargets, type MapTarget } from "@/lib/map-targets";
import { colors } from "@/lib/tokens";
import { groupElement, meElements, targetElement } from "./markers";
import { toDogamStyle } from "./mapStyle";

export type JejuMapHandle = {
  /** 보는 방향이 바뀌었을 때 */
  headingChanged: () => void;
  /** 고른 돌하르방으로 이동 */
  showTarget: (t: MapTarget) => void;
};

const toLngLat = (p: LatLng): [number, number] => [p.lng, p.lat];

/** "?" 원을 지도에 그릴 모양으로 */
function circles(targets: readonly MapTarget[]) {
  return {
    type: "FeatureCollection" as const,
    features: targets.flatMap((t) => {
      if (t.found) return [];
      const ring = Array.from({ length: 49 }, (_, i) =>
        toLngLat(destinationPoint(t.center, ((i % 48) / 48) * 2 * Math.PI, t.radiusM)),
      );
      return [{ type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [ring] } }];
    }),
  };
}

type Live = {
  lib: typeof import("maplibre-gl");
  map: MapLibreMap;
  targetMarkers: Marker[];
  /** 지금 그려진 묶음. 같으면 다시 그리지 않아요. */
  drawn: string;
  me: { ground: Marker; arrow: HTMLElement; body: Marker } | null;
  /** 처음 날아가는 중이거나 손으로 확대하는 중이면 따라가기를 잠깐 쉬어요 */
  busy: boolean;
  frame: number;
};

export function JejuMap({
  ref,
  targets,
  me,
  follow,
  headingRef,
  onSelect,
  onUserMove,
  onReady,
  onFail,
}: {
  ref: Ref<JejuMapHandle>;
  targets: readonly MapTarget[];
  me: LatLng | null;
  follow: boolean;
  headingRef: RefObject<number | null>;
  onSelect: (id: string) => void;
  onUserMove: () => void;
  onReady: () => void;
  onFail: () => void;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const liveRef = useRef<Live | null>(null);
  // 지도는 한 번만 만들고, 바뀌는 값은 여기에서 꺼내 써요
  const latest = useRef({ targets, me, follow, onSelect, onUserMove, onReady, onFail });
  useEffect(() => {
    latest.current = { targets, me, follow, onSelect, onUserMove, onReady, onFail };
  });

  /** 나와 방향을 조금씩 부드럽게 따라가요. 다 따라가면 멈춰서 배터리를 아껴요. */
  const chase = useCallback(() => {
    const live = liveRef.current;
    if (!live || live.frame) return;
    const step = () => {
      live.frame = 0;
      const { me: pos, follow: on } = latest.current;
      if (!on || !pos || live.busy || liveRef.current !== live) return;
      const c = live.map.getCenter();
      const turn = headingRef.current === null ? 0 : shortestTurn(live.map.getBearing(), headingRef.current);
      const far = distanceMeters({ lat: c.lat, lng: c.lng }, pos);
      if (far < 0.3 && Math.abs(turn) < 0.5) return;
      const k = 0.15;
      live.map.jumpTo({
        center: [c.lng + (pos.lng - c.lng) * k, c.lat + (pos.lat - c.lat) * k],
        bearing: live.map.getBearing() + turn * k,
      });
      live.frame = requestAnimationFrame(step);
    };
    live.frame = requestAnimationFrame(step);
  }, [headingRef]);

  /** 확대 정도에 맞춰 가까운 것끼리 묶어서 표시해요 */
  const drawPins = useCallback((force: boolean) => {
    const live = liveRef.current;
    if (!live) return;
    const groups = groupTargets(latest.current.targets, live.map.getZoom());
    const drawn = groups.map((g) => g.targets.map((t) => t.id).join(",")).join("|");
    if (!force && drawn === live.drawn) return;
    live.drawn = drawn;
    live.targetMarkers.forEach((m) => m.remove());
    live.targetMarkers = groups.map(({ center, targets: list }) => {
      const spread = () => {
        latest.current.onUserMove();
        const bounds = new live.lib.LngLatBounds();
        list.forEach((t) => bounds.extend(toLngLat(t.center)));
        live.map.fitBounds(bounds, { padding: 70, maxZoom: GROUP_MAX_ZOOM + 0.5, duration: 1200 });
      };
      const element =
        list.length > 1 ? groupElement(list, spread) : targetElement(list[0], () => latest.current.onSelect(list[0].id));
      return new live.lib.Marker({ element }).setLngLat(toLngLat(center)).addTo(live.map);
    });
  }, []);

  const drawTargets = useCallback(() => {
    const live = liveRef.current;
    if (!live) return;
    drawPins(true);
    live.map.getSource<GeoJSONSource>("hints")?.setData(circles(latest.current.targets));
  }, [drawPins]);

  const drawMe = useCallback(() => {
    const live = liveRef.current;
    const pos = latest.current.me;
    if (!live) return;
    if (!pos) {
      live.me?.ground.remove();
      live.me?.body.remove();
      live.me = null;
      return;
    }
    if (!live.me) {
      const el = meElements();
      live.me = {
        arrow: el.arrow,
        ground: new live.lib.Marker({ element: el.ground, pitchAlignment: "map", rotationAlignment: "map" })
          .setLngLat(toLngLat(pos))
          .addTo(live.map),
        body: new live.lib.Marker({ element: el.body, anchor: "bottom" }).setLngLat(toLngLat(pos)).addTo(live.map),
      };
    }
    live.me.ground.setLngLat(toLngLat(pos));
    live.me.body.setLngLat(toLngLat(pos));
    live.me.arrow.classList.toggle("hidden", headingRef.current === null);
    if (headingRef.current !== null) live.me.ground.setRotation(headingRef.current);
  }, [headingRef]);

  const flyToMe = useCallback(() => {
    const live = liveRef.current;
    const pos = latest.current.me;
    if (!live || !pos) return;
    // "움직임 줄이기" 설정이면 바로 도착해서, 도착 신호를 이동보다 먼저 기다려야 놓치지 않아요
    live.map.stop();
    live.busy = true;
    live.map.once("moveend", () => {
      live.busy = false;
      chase();
    });
    live.map.flyTo({ center: toLngLat(pos), zoom: FOLLOW_ZOOM, pitch: FOLLOW_PITCH, duration: 2000 });
  }, [chase]);

  // 지도 만들기 (화면을 떠나면 지도를 닫아서 배터리와 메모리를 아껴요)
  useEffect(() => {
    let cancelled = false;
    let opened = false;
    let collapse = 0;
    const stop = new AbortController();
    const fail = () => {
      if (!cancelled && !opened) latest.current.onFail();
    };
    const timer = window.setTimeout(fail, MAP_TIMEOUT_MS);

    void (async () => {
      try {
        const [lib, style] = await Promise.all([
          import("maplibre-gl"),
          fetch(MAP_STYLE_URL, { signal: stop.signal }).then((r) => {
            if (!r.ok) throw new Error("style");
            return r.json() as Promise<StyleSpecification>;
          }),
        ]);
        if (cancelled || !boxRef.current) return;
        lib.setWorkerUrl(`${window.location.origin}/maplibre/maplibre-gl-worker.mjs`);
        const map = new lib.Map({
          container: boxRef.current,
          style: toDogamStyle(style),
          center: toLngLat(JEJU_CENTER),
          zoom: JEJU_ZOOM,
          maxPitch: 65,
          attributionControl: { compact: true },
          locale: { "Map.Title": "돌하르방 지도", "AttributionControl.ToggleAttribution": "지도 출처 보기" },
        });
        const live: Live = { lib, map, targetMarkers: [], drawn: "", me: null, busy: false, frame: 0 };
        liveRef.current = live;

        // 축소할수록 표시를 작게
        const resizePins = () => {
          const scale = pinScale(map.getZoom());
          const box = map.getContainer();
          box.style.setProperty("--pin-scale", scale.toFixed(3));
          box.classList.toggle("[&_.pin-label]:invisible", scale < PIN_LABEL_MIN_SCALE);
        };
        resizePins();
        map.on("zoom", () => {
          resizePins();
          drawPins(false);
        });

        // 손으로 움직이면 따라가기를 멈춰요. 확대·축소는 따라가면서도 할 수 있어요.
        const byHand = (e: { originalEvent?: unknown }) => {
          if (e.originalEvent) latest.current.onUserMove();
        };
        map.on("dragstart", byHand);
        map.on("rotatestart", byHand);
        map.on("zoomstart", (e) => {
          if (e.originalEvent) live.busy = true;
        });
        map.on("zoomend", (e) => {
          if (!e.originalEvent) return;
          live.busy = false;
          chase();
        });
        map.on("load", () => {
          if (cancelled) return;
          opened = true;
          window.clearTimeout(timer);
          map.addSource("hints", { type: "geojson", data: circles(latest.current.targets) });
          map.addLayer({ id: "hints-fill", type: "fill", source: "hints", paint: { "fill-color": colors.basalt, "fill-opacity": 0.12 } });
          map.addLayer({
            id: "hints-line",
            type: "line",
            source: "hints",
            paint: { "line-color": colors.basalt, "line-width": 2, "line-dasharray": [2, 2], "line-opacity": 0.6 },
          });
          // 출처를 먼저 펼쳐 보여주고, 잠시 뒤 ⓘ 버튼으로 접어요 (화면 아래에도 늘 적혀 있어요)
          collapse = window.setTimeout(() => {
            const credit = boxRef.current?.querySelector(".maplibregl-ctrl-attrib");
            credit?.classList.remove("maplibregl-compact-show");
            credit?.removeAttribute("open");
          }, 5000);
          drawTargets();
          drawMe();
          if (latest.current.follow) flyToMe();
          latest.current.onReady();
        });
      } catch {
        fail();
      }
    })();

    return () => {
      cancelled = true;
      stop.abort();
      window.clearTimeout(timer);
      window.clearTimeout(collapse);
      const live = liveRef.current;
      liveRef.current = null;
      if (live) {
        cancelAnimationFrame(live.frame);
        live.map.remove();
      }
    };
  }, [chase, drawMe, drawPins, drawTargets, flyToMe]);

  useEffect(() => drawTargets(), [targets, drawTargets]);

  useEffect(() => {
    drawMe();
    chase();
  }, [me, drawMe, chase]);

  // 따라가기를 켜는 순간, 또는 켠 뒤 첫 위치를 받은 순간 내 쪽으로 이동해요
  const hasMe = me !== null;
  useEffect(() => {
    if (follow && hasMe) flyToMe();
  }, [follow, hasMe, flyToMe]);

  useImperativeHandle(
    ref,
    () => ({
      headingChanged: () => {
        drawMe();
        chase();
      },
      showTarget: (t) => {
        const live = liveRef.current;
        if (!live) return;
        live.map.flyTo({ center: toLngLat(t.center), zoom: 15.5, pitch: 45, offset: [0, -70], duration: 1500 });
      },
    }),
    [chase, drawMe],
  );

  // 지도 도구가 안쪽 div의 position 을 바꾸기 때문에, 자리 잡기는 바깥 div가 맡아요
  return (
    <div className="absolute inset-0">
      <div ref={boxRef} data-testid="map" className="h-full w-full text-caption!" />
    </div>
  );
}
