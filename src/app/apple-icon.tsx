import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { colors } from "@/lib/tokens";

// 아이폰 홈 화면용 PNG 아이콘: 물음표 돌하르방 로고를 그대로 써요
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default async function AppleIcon() {
  const png = await readFile(join(process.cwd(), "public/brand/icon-512.png"));
  const src = `data:image/png;base64,${png.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: colors.ivory }}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 이미지 생성용 */}
        <img src={src} width={180} height={180} alt="" />
      </div>
    ),
    size,
  );
}
