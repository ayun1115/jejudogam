import type { Metadata, Viewport } from "next";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { DemoBanner } from "@/components/DemoBanner";
import { OfflineBanner } from "@/components/OfflineBanner";
import { isDemoModeAllowed } from "@/lib/env";

export const metadata: Metadata = {
  title: "돌하르방 도감",
  description: "제주의 돌하르방을 직접 찾아가 사진으로 채우는 도감",
  applicationName: "돌하르방 도감",
  appleWebApp: { capable: true, title: "돌하르방 도감", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#3f4a3c",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-stone-100 text-stone-900">
        <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-stone-50 shadow-sm">
          <DemoBanner allowed={isDemoModeAllowed()} />
          <OfflineBanner />
          <main className="flex-1 px-4 pb-28 pt-4">{children}</main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
