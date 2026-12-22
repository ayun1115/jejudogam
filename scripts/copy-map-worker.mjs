// 지도(MapLibre)가 뒤에서 쓰는 작업자 파일을 public 폴더로 복사해요.
// npm run dev / build 앞에서 자동으로 실행돼서, 패키지 버전과 항상 같은 파일을 써요.
import { copyFileSync, mkdirSync } from "node:fs";

const from = new URL("../node_modules/maplibre-gl/dist/", import.meta.url);
const to = new URL("../public/maplibre/", import.meta.url);
mkdirSync(to, { recursive: true });
copyFileSync(new URL("maplibre-gl-worker.mjs", from), new URL("maplibre-gl-worker.mjs", to));
