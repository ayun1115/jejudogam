"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CircleUserRound, Map, Trophy } from "lucide-react";
import { cx } from "@/lib/cx";

const TABS = [
  { href: "/", label: "도감", Icon: BookOpen },
  { href: "/map", label: "지도", Icon: Map },
  { href: "/badges", label: "업적", Icon: Trophy },
  { href: "/me", label: "내 정보", Icon: CircleUserRound },
] as const;

/** 도감 탭에 속한 화면들 */
const DEX_PATHS = ["/card", "/stories"];

/** 지도 탭에 속한 화면 */
const MAP_PATHS = ["/map", "/capture"];

/** 내 정보 탭에 속한 화면 */
const ME_PATHS = ["/me", "/report", "/privacy"];

/** 아래쪽 탭 바 */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[480px] bg-surface/95 pb-[env(safe-area-inset-bottom)] shadow-lift backdrop-blur"
    >
      <ul className="grid grid-cols-4 px-2 py-1.5">
        {TABS.map(({ href, label, Icon }) => {
          const paths = href === "/" ? DEX_PATHS : href === "/map" ? MAP_PATHS : href === "/me" ? ME_PATHS : [href];
          const active = pathname === href || paths.some((p) => pathname.startsWith(p));
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "tap flex h-14 flex-col items-center justify-center gap-1 rounded-button text-caption transition-colors",
                  active ? "font-extrabold text-basalt" : "font-semibold text-text-soft",
                )}
              >
                <span
                  className={cx(
                    "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
                    active && "bg-muted",
                  )}
                >
                  <Icon aria-hidden size={20} strokeWidth={active ? 2.4 : 2} />
                </span>
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
