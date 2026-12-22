"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { DexCard } from "@/components/dex/DexCard";
import { StateView } from "@/components/StateView";
import { buttonClass } from "@/components/ui/Button";

export function CardFromQuery() {
  const id = useSearchParams().get("id");
  if (!id) {
    return (
      <StateView
        kind="empty"
        title="어떤 카드를 볼지 골라주세요"
        description="도감에서 칸을 누르면 카드가 열려요."
        action={
          <Link href="/" className={buttonClass()}>
            도감으로
          </Link>
        }
      />
    );
  }
  return <DexCard key={id} id={id} />;
}
