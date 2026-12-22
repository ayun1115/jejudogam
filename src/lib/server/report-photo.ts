// 제보 사진 받기 — 사진 속 위치·시간 정보(EXIF)는 저장하기 전에 빼요.

const MAX_BYTES = 4 * 1024 * 1024;

/** 사진이 없으면 null, 받을 수 없는 파일이면 "invalid" */
export async function readReportPhoto(v: FormDataEntryValue | null): Promise<Uint8Array | null | "invalid"> {
  if (!(v instanceof Blob) || v.size === 0) return null;
  if (v.size > MAX_BYTES) return "invalid";
  const b = new Uint8Array(await v.arrayBuffer());
  return b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? b : "invalid";
}

/** JPEG에서 부가 정보 칸(APP1~APP15, 설명)을 빼고 그림만 남겨요 */
export function cleanJpeg(b: Uint8Array): Uint8Array {
  const out: Uint8Array[] = [b.subarray(0, 2)];
  let i = 2;
  while (i + 4 <= b.length && b[i] === 0xff) {
    const marker = b[i + 1];
    if (marker === 0xda) break; // 여기부터 그림 내용
    const end = i + 2 + ((b[i + 2] << 8) | b[i + 3]);
    const extra = (marker >= 0xe1 && marker <= 0xef) || marker === 0xfe;
    if (!extra) out.push(b.subarray(i, end));
    i = end;
  }
  out.push(b.subarray(Math.min(i, b.length)));
  return new Uint8Array(Buffer.concat(out));
}
