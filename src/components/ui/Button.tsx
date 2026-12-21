import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cx } from "@/lib/cx";

type Variant = "primary" | "secondary" | "ghost";
type Size = "md" | "lg";

const VARIANT: Record<Variant, string> = {
  // 주요 버튼: 현무암 바탕 + 아이보리 글자 (주황 바탕 버튼은 쓰지 않아요)
  primary: "bg-basalt text-ivory shadow-soft active:brightness-125",
  // 보조 버튼: 흰 카드 + 옅은 선
  secondary: "bg-surface text-basalt ring-1 ring-line active:bg-muted",
  // 글자만 있는 버튼
  ghost: "bg-transparent text-basalt active:bg-muted",
};

const SIZE: Record<Size, string> = {
  md: "h-12 px-5 text-label",
  lg: "h-14 px-6 text-body",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", full = false) {
  return cx(
    "tap inline-flex items-center justify-center gap-2 rounded-button font-bold",
    "transition-[filter,background-color,transform] duration-150 active:scale-[0.98]",
    "disabled:cursor-not-allowed disabled:opacity-40",
    VARIANT[variant],
    SIZE[size],
    full && "w-full",
  );
}

export function Button({
  variant = "primary",
  size = "md",
  full,
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  full?: boolean;
  icon?: ReactNode;
}) {
  return (
    <button type="button" className={cx(buttonClass(variant, size, full), className)} {...rest}>
      {icon}
      {children}
    </button>
  );
}
