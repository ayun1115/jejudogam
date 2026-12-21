import { PageHeader } from "@/components/PageHeader";
import { StateView } from "@/components/StateView";
import { SourceNote } from "@/components/SourceNote";
import { brand } from "@/lib/tokens";

// 도감 화면 (뼈대). 디자인 시스템 확인 뒤 6개 화면 단계에서 완성해요.
export default function DexPage() {
  return (
    <section>
      <PageHeader title={brand.name} sub={<span data-testid="progress">0/0 수집</span>} />
      <StateView
        kind="empty"
        title="아직 도감에 등록된 돌하르방이 없어요"
        description="관리자가 돌하르방 데이터를 넣으면 여기에 ??? 칸이 나타나요."
      />
      <SourceNote />
    </section>
  );
}
