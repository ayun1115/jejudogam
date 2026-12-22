// 기준 사진(AI가 비교할 때 보는 사진) 찾기와 검사
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const MAX_BYTES = 2 * 1024 * 1024;

/** 파일 이름이 아니라 실제 내용으로 사진 종류를 알아내요 */
export function photoType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { ext: "jpg", type: "image/jpeg" };
  if (b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))) return { ext: "png", type: "image/png" };
  if (b.toString("latin1", 0, 4) === "RIFF" && b.toString("latin1", 8, 12) === "WEBP") return { ext: "webp", type: "image/webp" };
  return null;
}

/**
 * 돌하르방마다 폴더에서 기준 사진을 찾아요.
 * CSV의 ref_photo_path 에 파일 이름이 있으면 그 사진을, 비어 있으면 "번호.jpg"처럼 번호와 이름이 같은 사진을 써요.
 */
export function findRefPhotos(rows, dir) {
  const files = existsSync(dir) ? readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)) : [];
  const used = new Set();
  const photos = [];
  const errors = [];
  rows.forEach((row, i) => {
    const line = `${i + 2}번째 줄(${row.id})`;
    const file = row.ref_photo_path ?? files.find((f) => f.replace(/\.\w+$/, "").toLowerCase() === row.id.toLowerCase());
    if (!file) return;
    if (!files.includes(file)) return errors.push(`${line}: 기준 사진 "${file}"이 ${dir} 폴더에 없어요.`);
    used.add(file);
    const body = readFileSync(join(dir, file));
    const kind = photoType(body);
    if (!kind) return errors.push(`${line}: "${file}"은 JPEG·PNG·WebP 사진이 아니에요. (아이폰 HEIC는 JPEG로 바꿔주세요)`);
    if (body.length > MAX_BYTES) return errors.push(`${line}: "${file}"이 2MB보다 커요. 줄여서 넣어주세요.`);
    photos.push({ id: row.id, path: `${row.id}.${kind.ext}`, type: kind.type, body });
  });
  return { photos, errors, unused: files.filter((f) => !used.has(f)) };
}
