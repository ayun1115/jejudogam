import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** 앞 화면으로 돌아가는 링크 */
export function BackLink({ href = "/", label = "도감" }: { href?: string; label?: string }) {
  return (
    <Link href={href} className="tap -ml-2 mb-3 inline-flex items-center gap-1 pr-3 text-label font-bold text-basalt">
      <ChevronLeft aria-hidden size={20} strokeWidth={2.4} />
      {label}
    </Link>
  );
}
