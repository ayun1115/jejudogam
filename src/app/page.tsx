import { DexBook } from "@/components/dex/DexBook";
import { SourceNote } from "@/components/SourceNote";
import { Welcome } from "@/components/welcome/Welcome";

// 도감 화면
export default function DexPage() {
  return (
    <section>
      <Welcome />
      <DexBook />
      <SourceNote />
    </section>
  );
}
