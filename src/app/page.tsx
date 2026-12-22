import { DexBook } from "@/components/dex/DexBook";
import { SourceNote } from "@/components/SourceNote";
import { Welcome } from "@/components/welcome/Welcome";
import { isDemoModeAllowed } from "@/lib/env";

// 도감 화면
export default function DexPage() {
  return (
    <section>
      <Welcome demoAllowed={isDemoModeAllowed()} />
      <DexBook />
      <SourceNote />
    </section>
  );
}
