import { DexBook } from "@/components/dex/DexBook";
import { SourceNote } from "@/components/SourceNote";

// 도감 화면
export default function DexPage() {
  return (
    <section>
      <DexBook />
      <SourceNote />
    </section>
  );
}
