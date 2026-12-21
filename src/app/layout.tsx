import type { Metadata, Viewport } from "next";
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./globals.css";
import { BottomNav } from "@/components/BottomNav";
import { DemoBanner } from "@/components/DemoBanner";
import { OfflineBanner } from "@/components/OfflineBanner";
import { isDemoModeAllowed } from "@/lib/env";
import { brand, colors } from "@/lib/tokens";

export const metadata: Metadata = {
  title: brand.name,
  description: `${brand.slogan} 돌하르방을 직접 찾아가 사진으로 채우는 도감`,
  applicationName: brand.name,
  appleWebApp: { capable: true, title: brand.name, statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: colors.ivory,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full bg-ivory text-text">
        <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-ivory">
          <DemoBanner allowed={isDemoModeAllowed()} />
          <OfflineBanner />
          <main className="flex-1 px-5 pb-32 pt-6">{children}</main>
          <BottomNav />
        </div>
      </body>
    </html>
  );
}
