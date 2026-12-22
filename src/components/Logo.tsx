import Image from "next/image";
import { cx } from "@/lib/cx";
import { brand } from "@/lib/tokens";

const BOOK_MASK = "url(/brand/harubang-book.svg) center / contain no-repeat";

/** 도감을 든 하르방: 도감 화면 제목 왼쪽과 처음 안내에 써요 (바로 옆에 "제주도감" 글자가 있어서 화면 읽기에서는 건너뛰어요) */
export function HarubangBook({ className = "h-[58px]" }: { className?: string }) {
  return (
    <div
      aria-hidden
      data-testid="logo-harubang"
      className={cx("aspect-[568/932] shrink-0 bg-basalt", className)}
      style={{ mask: BOOK_MASK, WebkitMask: BOOK_MASK }}
    />
  );
}

/** 원본 로고 이미지 그대로 (public/brand/logo-horizontal.webp, 1344×756) */
export function Logo({ width = 320, priority }: { width?: number; priority?: boolean }) {
  return (
    <Image
      src="/brand/logo-horizontal.webp"
      alt={`${brand.name} — ${brand.slogan}`}
      width={width}
      height={Math.round((width * 756) / 1344)}
      priority={priority}
    />
  );
}
