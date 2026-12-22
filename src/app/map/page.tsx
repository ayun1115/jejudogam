import type { Metadata } from "next";
import { MapView } from "@/components/map/MapView";
import { PageHeader } from "@/components/PageHeader";
import { SourceNote } from "@/components/SourceNote";
import { MAP_CREDIT } from "@/lib/map-config";

export const metadata: Metadata = { title: "지도" };

// 지도 화면
export default function MapPage() {
  return (
    <section>
      <PageHeader title="지도" sub="? 구역 안에서 돌하르방을 찾아보세요." />
      <MapView />
      <SourceNote extra={MAP_CREDIT} />
    </section>
  );
}
