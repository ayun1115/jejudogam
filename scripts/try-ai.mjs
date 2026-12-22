// AI 사진 확인을 진짜 Gemini로 시험해요 (앱과 같은 코드를 써요).
//   1) data/ai-test 폴더에 사진을 넣어요. 돌하르방 사진은 이름을 o로, 아닌 사진은 x로 시작해요. (예: o1.jpg, x1.jpg)
//   2) npm run try:ai
// 사진 한 장마다 Gemini를 한 번 불러요. 사진은 구글로 보내지니 사람 얼굴이 없는 것만 넣어주세요.
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { checkPhoto, isPhotoCheckOn } from "../src/lib/server/photo-check.ts";

const DIR = "data/ai-test";
const LIMIT = 10; // 실수로 무료 한도를 다 쓰지 않게

const stop = (message) => {
  console.error(message);
  process.exit(1);
};
if (!isPhotoCheckOn()) stop(".env.local 의 GEMINI_API_KEY 가 비어 있어요.");
const files = existsSync(DIR) ? readdirSync(DIR).filter((f) => /^[ox].*\.(jpe?g|png|webp)$/i.test(f)) : [];
if (files.length === 0) stop(`${DIR} 폴더에 o1.jpg, x1.jpg 같은 사진이 없어요.`);
if (files.length > LIMIT) stop(`한 번에 ${LIMIT}장까지만 시험해요. 지금은 ${files.length}장이에요.`);

let right = 0;
let skipped = 0;
for (const f of files) {
  // 앱에서 보내는 것과 같은 크기로 줄여요 (사진 속 위치 정보도 이때 빠져요)
  const photo = await sharp(join(DIR, f)).rotate().resize(1600, 1600, { fit: "inside", withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
  const start = Date.now();
  const verdict = await checkPhoto(photo, [{ id: f, loadRef: null }]);
  const seconds = ((Date.now() - start) / 1000).toFixed(1);
  if (verdict.ok && verdict.check === "skipped") {
    skipped++;
    console.log(`${f}: 대답을 받지 못했어요 (${seconds}초)`);
    continue;
  }
  const good = verdict.ok === /^o/i.test(f);
  if (good) right++;
  console.log(`${f}: ${verdict.ok ? "돌하르방이에요" : "돌하르방이 아니에요"} → ${good ? "맞음" : "틀림"} (${seconds}초)`);
}
console.log(`\n${files.length}장 중 ${right}장 맞음, ${skipped}장은 대답 없음`);
