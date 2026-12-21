import { StateView } from "@/components/StateView";
import { SourceNote } from "@/components/SourceNote";

// 제보 화면 (뼈대)
export default function ReportPage() {
  return (
    <section aria-labelledby="report-title">
      <h1 id="report-title" className="mb-4 text-2xl font-extrabold text-basalt">
        제보하기
      </h1>
      <StateView
        kind="info"
        title="제보 기능은 준비 중이에요"
        description="도감에 없는 돌하르방이나 위치가 틀린 돌하르방을 알려줄 수 있게 될 거예요. 제보는 관리자가 확인한 뒤에만 다른 사람에게 보여요."
      />
      <SourceNote />
    </section>
  );
}
