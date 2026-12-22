import Link from "next/link";
import { ChevronLeft } from "lucide-react";

/** 도감으로 돌아가는 링크 (상세 카드, 이야기 모음) */
export function BackLink() {
  return (
    <Link href="/" className="tap -ml-2 mb-3 inline-flex items-center gap-1 pr-3 text-label font-bold text-basalt">
      <ChevronLeft aria-hidden size={20} strokeWidth={2.4} />
      도감
    </Link>
  );
}
