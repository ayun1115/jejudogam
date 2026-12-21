import { ImageResponse } from "next/og";

// 아이폰 홈 화면용 PNG 아이콘 (Next.js 기본 기능으로 그려요)
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#3f4a3c",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            width: 90,
            height: 120,
            borderRadius: 32,
            background: "#9aa596",
            display: "flex",
            justifyContent: "space-around",
            paddingTop: 36,
          }}
        >
          <div style={{ width: 16, height: 16, borderRadius: 8, background: "#3f4a3c" }} />
          <div style={{ width: 16, height: 16, borderRadius: 8, background: "#3f4a3c" }} />
        </div>
      </div>
    ),
    size,
  );
}
