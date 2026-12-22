import { Achievements } from "@/components/badges/Achievements";
import { PageHeader } from "@/components/PageHeader";
import { SourceNote } from "@/components/SourceNote";

// 업적 화면: 지역별 완성률, 배지, 최근 수집 기록
export default function BadgesPage() {
  return (
    <section>
      <PageHeader title="업적" sub="돌하르방을 찾을수록 배지가 모여요." />
      <Achievements />
      <SourceNote />
    </section>
  );
}
