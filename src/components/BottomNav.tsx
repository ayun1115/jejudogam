"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "도감", icon: "📖" },
  { href: "/map", label: "지도", icon: "🗺️" },
  { href: "/report", label: "제보", icon: "📮" },
  { href: "/me", label: "내 정보", icon: "🙂" },
] as const;

export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="주요 메뉴"
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[480px] border-t border-stone-200 bg-white pb-[env(safe-area-inset-bottom)]"
    >
      <ul className="grid grid-cols-4">
        {TABS.map((tab) => {
          const active = tab.href === "/" ? pathname === "/" : pathname.startsWith(tab.href);
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`tap flex h-16 flex-col items-center justify-center gap-0.5 text-xs ${
                  active ? "font-bold text-basalt" : "text-stone-500"
                }`}
              >
                <span aria-hidden className="text-xl">
                  {tab.icon}
                </span>
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
