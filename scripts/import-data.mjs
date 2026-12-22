// 돌하르방 CSV와 기준 사진(data/ref-photos 폴더)을 검사하고 Supabase에 넣어요.
//   npm run import:data              → 검사만 (아무것도 바꾸지 않아요)
//   npm run import:data -- --write   → 진짜로 넣기 (같은 번호는 새 내용으로 바꿔요. 지우지는 않아요)
//   파일을 바꾸려면 뒤에 경로를 적어요. 예: npm run import:data -- data/other.csv --write
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { checkRows } from "./dol-csv.mjs";
import { findRefPhotos } from "./ref-photos.mjs";

const PHOTO_DIR = "data/ref-photos";

const args = process.argv.slice(2);
const write = args.includes("--write");
const file = args.find((a) => !a.startsWith("--")) ?? "data/top30.csv";

const fail = (message) => {
  console.error(message);
  process.exit(1);
};

const { rows, errors } = checkRows(readFileSync(file, "utf8"));
const { photos, errors: photoErrors, unused } = findRefPhotos(rows, PHOTO_DIR);
errors.push(...photoErrors);
if (errors.length) fail(`${file}에 고칠 곳이 있어요. 아무것도 넣지 않았어요.\n- ${errors.join("\n- ")}`);
console.log(`${file}: ${rows.length}개 모두 검사를 통과했어요. 기준 사진은 ${photos.length}장이에요.`);
if (unused.length) console.log(`주의: 짝을 못 찾은 사진이 있어요 → ${unused.join(", ")}`);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) fail(".env.local 에 Supabase 주소와 서버 키가 없어서 데이터베이스는 보지 못했어요.");
const sb = createClient(url, key, { auth: { persistSession: false } });
const table = sb.from("dolharubang");

const { data: now, error: readError } = await table.select("id, ref_photo_path");
if (readError) fail(`데이터베이스를 읽지 못했어요: ${readError.message}`);
const known = new Map(now.map((r) => [r.id, r.ref_photo_path]));
const changed = rows.filter((r) => known.has(r.id)).length;
console.log(`지금 데이터베이스: ${now.length}개 → 새로 넣을 것 ${rows.length - changed}개, 내용을 바꿀 것 ${changed}개`);

if (!write) {
  console.log("검사만 했어요. 진짜로 넣으려면: npm run import:data -- --write");
} else {
  const uploaded = new Map();
  for (const p of photos) {
    const { error } = await sb.storage.from("ref-photos").upload(p.path, p.body, { contentType: p.type, upsert: true });
    if (error) fail(`${p.id} 기준 사진을 올리지 못했어요: ${error.message}\n돌하르방 정보는 바꾸지 않았어요. 다시 실행하면 이어서 올려요.`);
    uploaded.set(p.id, p.path);
  }
  // 이번에 새 사진이 없으면, 전에 올려둔 사진을 그대로 써요
  const photoOf = (id) => uploaded.get(id) ?? known.get(id) ?? null;
  const { error } = await table.upsert(rows.map((r) => ({ ...r, ref_photo_path: photoOf(r.id), source: "direct", updated_at: new Date().toISOString() })));
  if (error) fail(`넣지 못했어요: ${error.message}`);
  const { count, error: countError } = await table.select("id", { count: "exact", head: true });
  if (countError) fail(`넣었지만 다시 세어 보지 못했어요: ${countError.message}`);
  console.log(`다 넣었어요. 지금 데이터베이스에는 ${count}개가 있고, 기준 사진은 ${photos.length}장을 올렸어요.`);
}
