import type { Metadata } from "next";
import { DemoSwitch } from "@/components/map/DemoControls";
import { MapView } from "@/components/map/MapView";
import { PageHeader } from "@/components/PageHeader";
import { SourceNote } from "@/components/SourceNote";
import { isDemoModeAllowed } from "@/lib/env";
import { MAP_CREDIT } from "@/lib/map-config";

export const metadata: Metadata = { title: "지도" };

// 지도 화면
export default function MapPage() {
  return (
    <section>
      <PageHeader title="지도" sub="특징 힌트를 읽고 돌하르방을 찾아보세요." right={isDemoModeAllowed() && <DemoSwitch />} />
      <MapView />
      <SourceNote extra={MAP_CREDIT} />
    </section>
  );
}
