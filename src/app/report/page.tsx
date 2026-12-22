import { BackLink } from "@/components/BackLink";
import { PageHeader } from "@/components/PageHeader";
import { ReportForm } from "@/components/report/ReportForm";
import { SourceNote } from "@/components/SourceNote";

// 제보 화면: 도감에 없는 돌하르방, 위치가 틀린 돌하르방
export default function ReportPage() {
  return (
    <section>
      <BackLink href="/me" label="내 정보" />
      <PageHeader title="제보하기" sub="도감에 없는 돌하르방을 알려주세요." />
      <ReportForm />
      <SourceNote />
    </section>
  );
}
