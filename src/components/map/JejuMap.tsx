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
  JEJU_PITCH,
  JEJU_ZOOM,
  MAP_BOUNDS,
  MAP_MIN_ZOOM,
  MAP_STYLE_URL,
  MAP_TIMEOUT_MS,
  MAX_PITCH,
  PIN_LABEL_MIN_SCALE,
  STATUE_MIN_ZOOM,
  STATUE_PX,
  pinScale,
} from "@/lib/map-config";
import { groupTargets, type MapTarget } from "@/lib/map-targets";
import { colors } from "@/lib/tokens";
import { groupElement, meElement, overheadElement, targetElement } from "./markers";
import { toDogamStyle } from "./mapStyle";
import { statueLayer, type Statue } from "./statues";

export type JejuMapHandle = {
  /** 보는 방향이 바뀌었을 때 */
  headingChanged: () => void;
  /** 고른 돌하르방으로 이동 */
  showTarget: (t: MapTarget) => void;
  /** 제주 전체 보기 */
  showAll: () => void;
};

const toLngLat = (p: LatLng): [number, number] => [p.lng, p.lat];

/** 내가 화면 아래쪽에 서고 앞길이 넓게 보이도록 위를 비워요 */
const streetPadding = (map: MapLibreMap) => ({
  top: map.getContainer().clientHeight * 0.3,
  bottom: 0,
  left: 0,
  right: 0,
});

/** 보기로 한 못 찾은 곳 하나의 넓은 구역만 그려요 */
function circles(targets: readonly MapTarget[], areaId: string | null) {
  return {
    type: "FeatureCollection" as const,
    features: targets.flatMap((t) => {
      if (t.found || t.id !== areaId) return [];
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
  statues: Statue[];
  /** 화면에 보이는 나. 실제 위치로 부드럽게 걸어가요. */
  me: { marker: Marker; onHeight: (px: number | null) => void; at: LatLng; facing: number | null } | null;
  /** 처음 날아가는 중이거나 손으로 확대하는 중이면 따라가기를 잠깐 쉬어요 */
  busy: boolean;
  frame: number;
};

export function JejuMap({
  ref,
  targets,
  areaId,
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
  /** 대략적인 구역을 보기로 한 못 찾은 곳 */
  areaId: string | null;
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
  const latest = useRef({ targets, areaId, me, follow, onSelect, onUserMove, onReady, onFail });
  useEffect(() => {
    latest.current = { targets, areaId, me, follow, onSelect, onUserMove, onReady, onFail };
  });

  /** 보이는 나와 카메라가 실제 위치·방향을 조금씩 부드럽게 따라가요. 다 따라가면 멈춰서 배터리를 아껴요. */
  const chase = useCallback(() => {
    const live = liveRef.current;
    if (!live || live.frame) return;
    const step = () => {
      live.frame = 0;
      const { me: pos, follow: on } = latest.current;
      const me = live.me;
      if (!pos || !me || liveRef.current !== live) return;
      const k = 0.15;
      const heading = headingRef.current;
      let settled = true;

      const walk = distanceMeters(me.at, pos);
      const near = walk < 0.3 || walk > 200; // 너무 멀면 걷지 않고 바로 옮겨요
      if (!near) settled = false;
      me.at = near ? pos : { lat: me.at.lat + (pos.lat - me.at.lat) * k, lng: me.at.lng + (pos.lng - me.at.lng) * k };
      if (heading === null) me.facing = null;
      else {
        const turn = shortestTurn(me.facing ?? heading, heading);
        if (Math.abs(turn) >= 0.5) settled = false;
        me.facing = (me.facing ?? heading) + turn * k;
      }
      me.marker.setLngLat(toLngLat(me.at));

      if (on && !live.busy) {
        const c = live.map.getCenter();
        const turn = heading === null ? 0 : shortestTurn(live.map.getBearing(), heading);
        if (distanceMeters({ lat: c.lat, lng: c.lng }, me.at) >= 0.3 || Math.abs(turn) >= 0.5) {
          settled = false;
          live.map.jumpTo({
            center: [c.lng + (me.at.lng - c.lng) * k, c.lat + (me.at.lat - c.lat) * k],
            bearing: live.map.getBearing() + turn * k,
          });
        }
      }
      live.map.triggerRepaint();
      if (!settled) live.frame = requestAnimationFrame(step);
    };
    live.frame = requestAnimationFrame(step);
  }, [headingRef]);

  /** 확대 정도에 맞춰 가까운 것끼리 묶어서 표시해요 */
  const drawPins = useCallback((force: boolean) => {
    const live = liveRef.current;
    if (!live) return;
    const zoom = live.map.getZoom();
    const standing = zoom >= STATUE_MIN_ZOOM;
    // 못 찾은 곳은 위치를 알려주지 않게 표시를 올리지 않아요
    const groups = groupTargets(latest.current.targets.filter((t) => t.found), zoom);
    const drawn = `${standing}|` + groups.map((g) => g.targets.map((t) => t.id).join(",")).join("|");
    if (!force && drawn === live.drawn) return;
    live.drawn = drawn;
    live.targetMarkers.forEach((m) => m.remove());
    live.statues = [];
    live.targetMarkers = groups.map(({ center, targets: list }) => {
      const spread = () => {
        latest.current.onUserMove();
        const bounds = new live.lib.LngLatBounds();
        list.forEach((t) => bounds.extend(toLngLat(t.center)));
        live.map.fitBounds(bounds, { padding: 70, maxZoom: GROUP_MAX_ZOOM + 0.5, pitch: 45, duration: 1200 });
      };
      const t = list[0];
      const select = () => latest.current.onSelect(t.id);
      if (standing && list.length === 1) {
        const { element, onHeight } = overheadElement(t, select);
        onHeight(STATUE_PX);
        live.statues.push({ position: t.center, facing: null, look: t.found ? "found" : "hidden", onHeight });
        return new live.lib.Marker({ element, anchor: "bottom" }).setLngLat(toLngLat(t.center)).addTo(live.map);
      }
      const element = list.length > 1 ? groupElement(list, spread) : targetElement(t, select);
      return new live.lib.Marker({ element }).setLngLat(toLngLat(center)).addTo(live.map);
    });
  }, []);

  const drawTargets = useCallback(() => {
    const live = liveRef.current;
    if (!live) return;
    drawPins(true);
    live.map.getSource<GeoJSONSource>("hints")?.setData(circles(latest.current.targets, latest.current.areaId));
  }, [drawPins]);

  const drawMe = useCallback(() => {
    const live = liveRef.current;
    const pos = latest.current.me;
    if (!live) return;
    if (!pos) {
      live.me?.marker.remove();
      live.me = null;
      return;
    }
    if (!live.me) {
      const { element, onHeight } = meElement();
      live.me = {
        at: pos,
        facing: headingRef.current,
        onHeight,
        marker: new live.lib.Marker({ element, anchor: "bottom" }).setLngLat(toLngLat(pos)).addTo(live.map),
      };
    }
    chase();
  }, [headingRef, chase]);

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
    live.map.flyTo({
      center: toLngLat(pos),
      zoom: FOLLOW_ZOOM,
      pitch: FOLLOW_PITCH,
      padding: streetPadding(live.map),
      duration: 2000,
    });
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
          // 내 위치를 모르면 제주 전체를 보여주고, 알면 내 쪽으로 날아가요
          center: toLngLat(JEJU_CENTER),
          zoom: JEJU_ZOOM,
          pitch: JEJU_PITCH,
          maxPitch: MAX_PITCH,
          minZoom: MAP_MIN_ZOOM,
          maxBounds: [MAP_BOUNDS.west, MAP_BOUNDS.south, MAP_BOUNDS.east, MAP_BOUNDS.north],
          // 화면이 촘촘한 휴대폰은 이미 매끈해서, 일반 모니터에서만 테두리를 다듬어요
          canvasContextAttributes: { antialias: window.devicePixelRatio < 2 },
          attributionControl: { compact: true },
          locale: { "Map.Title": "돌하르방 지도", "AttributionControl.ToggleAttribution": "지도 출처 보기" },
        });
        const live: Live = { lib, map, targetMarkers: [], drawn: "", statues: [], me: null, busy: false, frame: 0 };
        liveRef.current = live;

        // 축소할수록 표시를 작게
        const resizePins = () => {
          const scale = pinScale(map.getZoom());
          const box = map.getContainer();
          box.style.setProperty("--pin-scale", scale.toFixed(3));
          if (map.getZoom() < STATUE_MIN_ZOOM) live.me?.onHeight(null);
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
          map.addSource("hints", { type: "geojson", data: circles(latest.current.targets, latest.current.areaId) });
          map.addLayer({ id: "hints-fill", type: "fill", source: "hints", paint: { "fill-color": colors.basalt, "fill-opacity": 0.12 } });
          map.addLayer({
            id: "hints-line",
            type: "line",
            source: "hints",
            paint: { "line-color": colors.basalt, "line-width": 2, "line-dasharray": [2, 2], "line-opacity": 0.6 },
          });
          map.addLayer(
            statueLayer(
              lib,
              () => {
                if (map.getZoom() < STATUE_MIN_ZOOM) return [];
                const me: Statue[] = live.me ? [{ position: live.me.at, facing: live.me.facing, look: "me", onHeight: live.me.onHeight }] : [];
                return [...live.statues, ...me];
              },
              // 확대 정도가 바뀌어도 화면에서 비슷한 키로 보이게 미터로 바꿔요
              () => {
                const metersPerPx = (78_271.5 * Math.cos((map.getCenter().lat * Math.PI) / 180)) / 2 ** map.getZoom();
                return STATUE_PX * pinScale(map.getZoom()) * metersPerPx;
              },
            ),
          );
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

  useEffect(() => drawTargets(), [targets, areaId, drawTargets]);

  useEffect(() => drawMe(), [me, drawMe]);

  // 따라가기를 켜는 순간, 또는 켠 뒤 첫 위치를 받은 순간 내 쪽으로 이동해요
  const hasMe = me !== null;
  useEffect(() => {
    if (follow && hasMe) flyToMe();
  }, [follow, hasMe, flyToMe]);

  useImperativeHandle(
    ref,
    () => ({
      headingChanged: chase,
      showTarget: (t) => {
        const live = liveRef.current;
        if (!live) return;
        if (!t.found) {
          // 구역 전체가 카메라 버튼과 정보 카드 위쪽에 들어오게
          const { clientWidth: w, clientHeight: h } = live.map.getContainer();
          const metersPerPx = (t.radiusM * 2.3) / Math.min(w, h * 0.27);
          live.map.flyTo({
            center: toLngLat(t.center),
            zoom: Math.log2((78_271.5 * Math.cos((t.center.lat * Math.PI) / 180)) / metersPerPx),
            pitch: 0,
            padding: { top: 0, bottom: h * 0.67, left: 0, right: 0 },
            duration: 1500,
          });
          return;
        }
        live.map.flyTo({
          center: toLngLat(t.center),
          zoom: 16.3,
          pitch: 60,
          // 아래쪽 카메라 버튼과 정보 카드에 가리지 않게
          padding: { top: 60, bottom: live.map.getContainer().clientHeight * 0.4, left: 0, right: 0 },
          duration: 1500,
        });
      },
      showAll: () => {
        liveRef.current?.map.flyTo({
          center: toLngLat(JEJU_CENTER),
          zoom: JEJU_ZOOM,
          pitch: JEJU_PITCH,
          bearing: 0,
          padding: { top: 0, bottom: 0, left: 0, right: 0 },
          duration: 2000,
        });
      },
    }),
    [chase],
  );

  // 지도 도구가 안쪽 div의 position 을 바꾸기 때문에, 자리 잡기는 바깥 div가 맡아요
  return (
    <div className="absolute inset-0">
      <div ref={boxRef} data-testid="map" className="h-full w-full text-caption!" />
    </div>
  );
}
