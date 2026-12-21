import { StateView } from "@/components/StateView";
import { SourceNote } from "@/components/SourceNote";

// 도감 화면 (뼈대). 기능 구현 단계에서 Supabase 데이터로 칸을 채워요.
export default function DexPage() {
  return (
    <section aria-labelledby="dex-title">
      <header className="mb-4">
        <h1 id="dex-title" className="text-2xl font-extrabold text-basalt">
          돌하르방 도감
        </h1>
        <p className="mt-1 text-sm text-stone-600" data-testid="progress">
          0/0 수집
        </p>
      </header>

      <StateView
        kind="empty"
        title="아직 도감에 등록된 돌하르방이 없어요"
        description="관리자가 돌하르방 데이터를 넣으면 여기에 ??? 칸이 나타나요."
      />

      <SourceNote />
    </section>
  );
}
