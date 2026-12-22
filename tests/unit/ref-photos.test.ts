import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { findRefPhotos } from "../../scripts/ref-photos.mjs";

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0]);
const row = (id: string, ref_photo_path: string | null = null) => ({ id, ref_photo_path });
let dir: string;
beforeEach(() => void (dir = mkdtempSync(join(tmpdir(), "ref-"))));
afterEach(() => rmSync(dir, { recursive: true }));

describe("기준 사진 찾기", () => {
  it("번호와 이름이 같거나 CSV에 적힌 사진을 찾고, 남은 사진을 알려준다", () => {
    for (const f of ["jj-001.JPG", "북촌.jpg", "남는것.jpg"]) writeFileSync(join(dir, f), JPEG);
    const r = findRefPhotos([row("JJ-001"), row("JJ-002", "북촌.jpg"), row("JJ-003")], dir);
    expect(r.errors).toEqual([]);
    expect(r.photos.map((p) => p.path)).toEqual(["JJ-001.jpg", "JJ-002.jpg"]);
    expect(r.unused).toEqual(["남는것.jpg"]);
  });
  it("없는 사진, 사진이 아닌 파일, 너무 큰 사진은 줄 번호와 이유를 알려준다", () => {
    writeFileSync(join(dir, "JJ-002.jpg"), "글자");
    writeFileSync(join(dir, "JJ-003.jpg"), Buffer.concat([JPEG, Buffer.alloc(2 * 1024 * 1024)]));
    const { errors, photos } = findRefPhotos([row("JJ-001", "없음.jpg"), row("JJ-002"), row("JJ-003")], dir);
    expect(photos).toEqual([]);
    expect(errors[0]).toMatch(/2번째 줄\(JJ-001\).*폴더에 없어요/);
    expect(errors[1]).toMatch(/3번째 줄\(JJ-002\).*사진이 아니에요/);
    expect(errors[2]).toMatch(/4번째 줄\(JJ-003\).*2MB/);
  });
  it("폴더가 없어도 사진 없이 진행한다", () => {
    expect(findRefPhotos([row("JJ-001")], join(dir, "없는폴더"))).toEqual({ photos: [], errors: [], unused: [] });
  });
});
