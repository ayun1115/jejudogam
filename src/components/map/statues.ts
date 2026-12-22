// 지도 위에 서 있는 입체 하르방. 둥근 덩어리들을 쌓아 모양을 만들고, 지도 도구(WebGL)로 바로 그려요.
import type { CustomLayerInterface, Map as MapLibreMap } from "maplibre-gl";
import type { LatLng } from "@/lib/geo";
import { colors } from "@/lib/tokens";

export type Statue = {
  position: LatLng;
  /** 바라보는 방향(북쪽 0, 동쪽 90). null 이면 화면을 보는 사람 쪽을 봐요. */
  facing: number | null;
  look: "me" | "found" | "hidden";
  /** 화면에 그려진 키(px)를 알려줘요. 머리 위 표시 자리를 맞출 때 써요. */
  onHeight?: (px: number) => void;
};

/** [그늘진 색, 밝은 색]. 못 찾은 하르방은 흐릿한 돌빛이에요. */
const LOOKS: Record<Statue["look"], [string, string]> = {
  me: [colors.basalt, colors.textSoft],
  found: [colors.text, colors.line],
  hidden: [colors.textSoft, colors.muted],
};

type V3 = [number, number, number];
/** 둥근 덩어리: 가운데, 반지름, 각진 정도(1 = 공, 작을수록 네모), 밝기. 키는 1, 앞쪽은 -y */
const PARTS: { at: V3; r: V3; box?: number; tint?: number }[] = [
  { at: [0, 0, 0.03], r: [0.27, 0.23, 0.035], box: 0.5, tint: 0.8 }, // 받침
  { at: [0, 0, 0.26], r: [0.23, 0.17, 0.25], box: 0.65 }, // 몸
  { at: [-0.225, -0.01, 0.31], r: [0.075, 0.1, 0.16] }, // 팔
  { at: [0.225, -0.01, 0.31], r: [0.075, 0.1, 0.16] },
  { at: [-0.09, -0.165, 0.345], r: [0.11, 0.05, 0.05], box: 0.8, tint: 1.12 }, // 손: 한쪽이 더 높아요
  { at: [0.09, -0.165, 0.225], r: [0.11, 0.05, 0.05], box: 0.8, tint: 1.12 },
  { at: [0, 0, 0.6], r: [0.2, 0.17, 0.2], box: 0.85 }, // 얼굴
  { at: [-0.2, 0.01, 0.6], r: [0.035, 0.045, 0.085] }, // 귀
  { at: [0.2, 0.01, 0.6], r: [0.035, 0.045, 0.085] },
  { at: [-0.085, -0.15, 0.64], r: [0.058, 0.045, 0.05], tint: 1.2 }, // 눈
  { at: [0.085, -0.15, 0.64], r: [0.058, 0.045, 0.05], tint: 1.2 },
  { at: [0, -0.175, 0.575], r: [0.045, 0.055, 0.075], tint: 1.1 }, // 코
  { at: [0, -0.155, 0.475], r: [0.075, 0.03, 0.014], tint: 0.55 }, // 입
  { at: [0, 0, 0.745], r: [0.295, 0.25, 0.06], box: 0.9 }, // 모자챙
  { at: [0, 0, 0.8], r: [0.215, 0.19, 0.2] }, // 모자
];

/** 점마다 [자리 3, 방향 3, 밝기 1] */
export function buildMesh(): { vertices: Float32Array<ArrayBuffer>; indices: Uint16Array<ArrayBuffer> } {
  const [around, up] = [18, 12];
  const pow = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;
  const vertices: number[] = [];
  const indices: number[] = [];
  for (const { at, r, box = 1, tint = 1 } of PARTS) {
    const start = vertices.length / 7;
    for (let j = 0; j <= up; j++) {
      const v = (j / up - 0.5) * Math.PI;
      for (let i = 0; i <= around; i++) {
        const u = (i / around) * 2 * Math.PI;
        const shape = (e: number): V3 => [
          pow(Math.cos(v), e) * pow(Math.cos(u), e),
          pow(Math.cos(v), e) * pow(Math.sin(u), e),
          pow(Math.sin(v), e),
        ];
        const p = shape(box);
        const n = shape(2 - box).map((x, k) => x / r[k]);
        const len = Math.hypot(...n) || 1;
        vertices.push(...p.map((x, k) => at[k] + x * r[k]), ...n.map((x) => x / len), tint);
        if (i < around && j < up) {
          const a = start + j * (around + 1) + i;
          const b = a + around + 1;
          indices.push(a, a + 1, b, b, a + 1, b + 1);
        }
      }
    }
  }
  return { vertices: new Float32Array(vertices), indices: new Uint16Array(indices) };
}

const VERTEX = `#version 300 es
in vec3 aPos; in vec3 aNormal; in float aTint;
uniform mat4 uMatrix; uniform vec2 uTurn;
out vec3 vNormal; out float vTint;
void main() {
  vNormal = vec3(aNormal.x * uTurn.x - aNormal.y * uTurn.y, aNormal.x * uTurn.y + aNormal.y * uTurn.x, aNormal.z);
  vTint = aTint;
  gl_Position = uMatrix * vec4(aPos, 1.0);
}`;
const FRAGMENT = `#version 300 es
precision mediump float;
in vec3 vNormal; in float vTint;
uniform vec3 uDark; uniform vec3 uLight;
out vec4 color;
void main() {
  float light = dot(normalize(vNormal), normalize(vec3(-0.55, -0.6, 0.75))) * 0.5 + 0.5;
  color = vec4(mix(uDark, uLight, clamp(light * light * vTint, 0.0, 1.0)), 1.0);
}`;

const rgb = (hex: string): V3 => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as V3;

/**
 * 하르방 키(미터)를 heightM 이 정하고, 그릴 하르방은 list 가 알려줘요.
 * 길을 찾는 표시라서 건물 뒤에 있어도 가려지지 않게 그려요.
 */
export function statueLayer(
  lib: typeof import("maplibre-gl"),
  list: () => readonly Statue[],
  heightM: () => number,
): CustomLayerInterface {
  let map: MapLibreMap;
  let program: WebGLProgram;
  let vao: WebGLVertexArrayObject;
  let buffers: WebGLBuffer[] = [];
  let count = 0;
  let uniform: Record<"uMatrix" | "uTurn" | "uDark" | "uLight", WebGLUniformLocation | null>;

  return {
    id: "statues",
    type: "custom",
    renderingMode: "3d",
    onAdd(m, gl) {
      map = m;
      program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      uniform = {
        uMatrix: gl.getUniformLocation(program, "uMatrix"),
        uTurn: gl.getUniformLocation(program, "uTurn"),
        uDark: gl.getUniformLocation(program, "uDark"),
        uLight: gl.getUniformLocation(program, "uLight"),
      };
      const mesh = buildMesh();
      count = mesh.indices.length;
      buffers = [gl.createBuffer(), gl.createBuffer()];
      vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0]);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.vertices, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1]);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, mesh.indices, gl.STATIC_DRAW);
      for (const [name, size, offset] of [["aPos", 3, 0], ["aNormal", 3, 12], ["aTint", 1, 24]] as const) {
        const at = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(at);
        gl.vertexAttribPointer(at, size, gl.FLOAT, false, 28, offset);
      }
      gl.bindVertexArray(null);
    },
    onRemove(_m, gl) {
      buffers.forEach((b) => gl.deleteBuffer(b));
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
    },
    render(gl, { defaultProjectionData }) {
      const statues = list();
      if (statues.length === 0) return;
      const main = defaultProjectionData.mainMatrix;
      const bearing = (map.getBearing() * Math.PI) / 180;
      const screenH = map.getContainer().clientHeight;
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.depthRange(0, 0.02); // 건물보다 앞
      gl.disable(gl.CULL_FACE);
      gl.disable(gl.BLEND);
      gl.disable(gl.STENCIL_TEST);

      for (const s of statues) {
        const c = lib.MercatorCoordinate.fromLngLat(s.position);
        const size = c.meterInMercatorCoordinateUnits() * heightM();
        const turn = s.facing === null ? -bearing : Math.PI - (s.facing * Math.PI) / 180;
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        // 하르방의 오른쪽·앞뒤·위·자리를 지도 좌표로. 작은 값이 뭉개지지 않게 여기서 미리 곱해요.
        const cols = [
          [cos * size, -sin * size, 0, 0],
          [-sin * size, -cos * size, 0, 0],
          [0, 0, size, 0],
          [c.x, c.y, 0, 1],
        ];
        const matrix = new Float32Array(16);
        cols.forEach((col, k) => {
          for (let row = 0; row < 4; row++) {
            matrix[k * 4 + row] = col.reduce((sum, v, n) => sum + v * main[n * 4 + row], 0);
          }
        });
        if (matrix[15] <= 0) continue; // 카메라 뒤
        const foot = matrix[13] / matrix[15];
        const head = (matrix[13] + matrix[9]) / (matrix[15] + matrix[11]);
        s.onHeight?.(((head - foot) * screenH) / 2);

        const [dark, light] = LOOKS[s.look];
        gl.uniformMatrix4fv(uniform.uMatrix, false, matrix);
        gl.uniform2f(uniform.uTurn, Math.cos(turn + bearing), Math.sin(turn + bearing));
        gl.uniform3fv(uniform.uDark, rgb(dark));
        gl.uniform3fv(uniform.uLight, rgb(light));
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      }
      gl.bindVertexArray(null);
      gl.depthRange(0, 1);
    },
  };
}
