// 무료 지도 스타일을 제주도감 색과 한글 이름으로 바꿔요.
import type { StyleSpecification } from "maplibre-gl";
import { JEJU_AREAS } from "@/lib/map-config";
import { colors } from "@/lib/tokens";

/** 한글 이름을 먼저 쓰고, 없으면 원래 이름 */
const KOREAN_NAME = ["coalesce", ["get", "name:ko"], ["get", "name:nonlatin"], ["get", "name"]];

/** 제주만 남기고 온 세상을 덮는 모양 (제주 자리에 구멍이 뚫린 큰 네모) */
export function outsideJeju() {
  const ring = ([w, s, e, n]: readonly [number, number, number, number]) => [[w, s], [e, s], [e, n], [w, n], [w, s]];
  return {
    type: "Feature" as const,
    properties: {},
    geometry: { type: "Polygon" as const, coordinates: [ring([-180, -85, 180, 85]), ...JEJU_AREAS.map(ring)] },
  };
}

/** 하르방과 길이 잘 보이게 건물을 실제보다 낮게 그려요 */
const BUILDING_SCALE = 0.55;

const FILL: Record<string, string> = {
  background: colors.ivory,
  water: colors.line,
  park: colors.muted,
  landcover_wood: colors.muted,
  landuse_residential: colors.ivory,
  building: colors.muted,
};

export function toDogamStyle(style: StyleSpecification): StyleSpecification {
  const layers = style.layers.map((layer) => {
    const l = structuredClone(layer) as { id: string; type: string; layout?: Record<string, unknown>; paint?: Record<string, unknown> };
    const color = FILL[l.id];
    if (color && l.type === "background") l.paint = { ...l.paint, "background-color": color };
    if (color && l.type === "fill") l.paint = { ...l.paint, "fill-color": color };
    if (l.type === "symbol") {
      // 도로 번호는 그대로 두고, 이름만 한글로
      if (JSON.stringify(l.layout?.["text-field"] ?? "").includes("name")) {
        l.layout = { ...l.layout, "text-field": KOREAN_NAME };
      }
      l.paint = { ...l.paint, "text-color": colors.text, "text-halo-color": colors.ivory };
    }
    return l;
  });

  // 가까이 보면 건물이 살짝 솟아 보여요
  const firstLabel = layers.findIndex((l) => l.type === "symbol");
  layers.splice(firstLabel < 0 ? layers.length : firstLabel, 0, {
    id: "building-3d",
    type: "fill-extrusion",
    source: "openmaptiles",
    "source-layer": "building",
    minzoom: 14,
    paint: {
      "fill-extrusion-color": colors.surface,
      "fill-extrusion-height": ["*", BUILDING_SCALE, ["coalesce", ["get", "render_height"], 4]],
      "fill-extrusion-base": ["*", BUILDING_SCALE, ["coalesce", ["get", "render_min_height"], 0]],
      "fill-extrusion-opacity": 0.75,
    },
  } as (typeof layers)[number]);

  // 이름표까지 가리도록 맨 위에 덮어요
  layers.push({ id: "outside-jeju", type: "fill", source: "outside-jeju", paint: { "fill-color": colors.line } } as unknown as (typeof layers)[number]);
  const sources = { ...style.sources, "outside-jeju": { type: "geojson" as const, data: outsideJeju() } };

  // 멀리 갈수록 옅어지는 땅과 하늘
  const sky = {
    "sky-color": colors.line,
    "horizon-color": colors.surface,
    "fog-color": colors.ivory,
    "sky-horizon-blend": 0.7,
    "horizon-fog-blend": 0.6,
    "fog-ground-blend": 0.75,
  };

  return { ...style, sources, sky, layers: layers as unknown as StyleSpecification["layers"] };
}
