// 지도 위에 서 있는 입체 모형: 나(탐험가)와 돌하르방.
// 모형은 블렌더로 만들었어요(art/characters.blend). 지도 도구(WebGL)로 바로 그려요.
import type { CustomLayerInterface, Map as MapLibreMap } from "maplibre-gl";
import type { LatLng } from "@/lib/geo";
import { colors } from "@/lib/tokens";
import explorer from "./models/explorer.json";
import harubang from "./models/harubang.json";
import question from "./models/question.json";

export type Statue = {
  position: LatLng;
  /** 바라보는 방향(북쪽 0, 동쪽 90). null 이면 화면을 보는 사람 쪽을 봐요. */
  facing: number | null;
  look: Look;
  /** 화면에 그려진 키(px)를 알려줘요. 머리 위 표시 자리를 맞출 때 써요. */
  onHeight?: (px: number) => void;
};

/** me = 탐험가, found = 찾은 하르방, hidden = 못 찾은 하르방(흐린 돌빛 + ?) */
type Look = "me" | "found" | "hidden";
type ColorName = keyof typeof colors;
/** 색 이름 → 꼭짓점 좌표(1000 = 키 1). 세 점이 삼각형 하나예요. */
export type Model = Partial<Record<ColorName, number[]>>;

/** 못 찾은 하르방은 눈·입까지 모두 같은 연한 돌빛으로 */
const FADED: Partial<Record<ColorName, ColorName>> = { textSoft: "line", text: "line" };

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** 점마다 [자리 3, 면 방향 3, 색 3, 진하기 1] */
const STRIDE = 10;

/** 면마다 방향이 하나라서 각진 로우폴리 느낌이 나요 */
export function modelVertices(model: Model, recolor: Partial<Record<ColorName, ColorName>> = {}): number[] {
  const out: number[] = [];
  for (const [name, points] of Object.entries(model) as [ColorName, number[]][]) {
    const color = rgb(colors[recolor[name] ?? name]);
    for (let i = 0; i < points.length; i += 9) {
      const [ax, ay, az, bx, by, bz, cx, cy, cz] = points.slice(i, i + 9).map((v) => v / 1000);
      const [ux, uy, uz, vx, vy, vz] = [bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az];
      const n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
      const len = Math.hypot(...n) || 1;
      const normal = n.map((v) => v / len);
      for (const p of [[ax, ay, az], [bx, by, bz], [cx, cy, cz]]) out.push(...p, ...normal, ...color, 1);
    }
  }
  return out;
}

/** 내 발밑: 파란 원과, 방향을 알 때 앞을 비추는 부채꼴 */
function groundVertices(kind: "disc" | "beam"): number[] {
  const color = rgb(colors.me);
  const out: number[] = [];
  const point = (a: number, r: number, alpha: number) => out.push(Math.sin(a) * r, -Math.cos(a) * r, 0.004, 0, 0, 1, ...color, alpha);
  const [from, to, steps] = kind === "disc" ? [0, 2 * Math.PI, 36] : [-0.5, 0.5, 10];
  for (let i = 0; i < steps; i++) {
    const [a, b] = [i, i + 1].map((k) => from + ((to - from) * k) / steps);
    if (kind === "beam") {
      // 멀어질수록 옅어져요
      point(0, 0, 0.9);
      point(a, 2.2, 0);
      point(b, 2.2, 0);
      continue;
    }
    point(0, 0, 0.3);
    point(a, 0.42, 0.3);
    point(b, 0.42, 0.3);
    // 진한 테두리
    for (const [angle, r] of [[a, 0.42], [a, 0.47], [b, 0.47], [a, 0.42], [b, 0.47], [b, 0.42]]) point(angle, r, 0.95);
  }
  return out;
}

const VERTEX = `#version 300 es
in vec3 aPos; in vec3 aNormal; in vec4 aColor;
uniform mat4 uMatrix; uniform vec2 uTurn;
out vec3 vNormal; out vec4 vColor;
void main() {
  vNormal = vec3(aNormal.x * uTurn.x - aNormal.y * uTurn.y, aNormal.x * uTurn.y + aNormal.y * uTurn.x, aNormal.z);
  vColor = aColor;
  gl_Position = uMatrix * vec4(aPos, 1.0);
}`;
const FRAGMENT = `#version 300 es
precision mediump float;
in vec3 vNormal; in vec4 vColor;
out vec4 color;
void main() {
  float light = dot(normalize(vNormal), normalize(vec3(-0.55, -0.6, 0.75))) * 0.5 + 0.5;
  // 지도 도구는 투명도를 미리 곱한 색을 써요
  color = vec4(min(vColor.rgb * mix(0.55, 1.12, light), 1.0) * vColor.a, vColor.a);
}`;

/**
 * 모형의 키(미터)를 heightM 이 정하고, 그릴 모형은 list 가 알려줘요.
 * 길을 찾는 표시라서 건물 뒤에 있어도 가려지지 않게 그려요.
 */
export function statueLayer(
  lib: typeof import("maplibre-gl"),
  list: () => readonly Statue[],
  heightM: () => number,
): CustomLayerInterface {
  let map: MapLibreMap;
  let program: WebGLProgram;
  let shapes: Record<Look | "disc" | "beam", { vao: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number }>;
  let uniform: Record<"uMatrix" | "uTurn", WebGLUniformLocation | null>;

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
      };
      const upload = (vertices: number[]) => {
        const vao = gl.createVertexArray();
        const buffer = gl.createBuffer();
        gl.bindVertexArray(vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
        for (const [name, size, offset] of [["aPos", 3, 0], ["aNormal", 3, 3], ["aColor", 4, 6]] as const) {
          const at = gl.getAttribLocation(program, name);
          gl.enableVertexAttribArray(at);
          gl.vertexAttribPointer(at, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
        }
        gl.bindVertexArray(null);
        return { vao, buffer, count: vertices.length / STRIDE };
      };
      shapes = {
        me: upload(modelVertices(explorer)),
        found: upload(modelVertices(harubang)),
        hidden: upload([...modelVertices(harubang, FADED), ...modelVertices(question)]),
        disc: upload(groundVertices("disc")),
        beam: upload(groundVertices("beam")),
      };
    },
    onRemove(_m, gl) {
      Object.values(shapes).forEach(({ vao, buffer }) => {
        gl.deleteVertexArray(vao);
        gl.deleteBuffer(buffer);
      });
      gl.deleteProgram(program);
    },
    render(gl, { defaultProjectionData }) {
      const statues = list();
      if (statues.length === 0) return;
      const main = defaultProjectionData.mainMatrix;
      const bearing = (map.getBearing() * Math.PI) / 180;
      const screenH = map.getContainer().clientHeight;
      gl.useProgram(program);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.depthMask(true);
      gl.depthRange(0, 0.02); // 건물보다 앞
      gl.disable(gl.CULL_FACE);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.disable(gl.STENCIL_TEST);

      for (const s of statues) {
        const c = lib.MercatorCoordinate.fromLngLat(s.position);
        const size = c.meterInMercatorCoordinateUnits() * heightM();
        const turn = s.facing === null ? -bearing : Math.PI - (s.facing * Math.PI) / 180;
        const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
        // 모형의 오른쪽·앞뒤·위·자리를 지도 좌표로. 작은 값이 뭉개지지 않게 여기서 미리 곱해요.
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

        gl.uniformMatrix4fv(uniform.uMatrix, false, matrix);
        gl.uniform2f(uniform.uTurn, Math.cos(turn + bearing), Math.sin(turn + bearing));
        const draw = (name: keyof typeof shapes) => {
          gl.bindVertexArray(shapes[name].vao);
          gl.drawArrays(gl.TRIANGLES, 0, shapes[name].count);
        };
        if (s.look === "me") {
          gl.enable(gl.BLEND);
          gl.depthMask(false);
          if (s.facing !== null) draw("beam");
          draw("disc");
          gl.depthMask(true);
        }
        gl.disable(gl.BLEND);
        draw(s.look);
      }
      gl.bindVertexArray(null);
      gl.depthRange(0, 1);
    },
  };
}
