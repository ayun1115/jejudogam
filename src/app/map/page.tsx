import { StateView } from "@/components/StateView";
import { SourceNote } from "@/components/SourceNote";

// 지도 화면 (뼈대). 카카오맵은 카카오 개발자 설정 뒤에 붙여요.
export default function MapPage() {
  return (
    <section aria-labelledby="map-title">
      <h1 id="map-title" className="mb-4 text-2xl font-extrabold text-basalt">
        지도
      </h1>
      <StateView
        kind="info"
        title="지도는 준비 중이에요"
        description="카카오맵 설정이 끝나면 ? 구역과 내 위치가 여기에 보여요. 지도가 안 뜰 때는 가까운 ? 구역 목록과 거리로 보여드려요."
      />
      <SourceNote extra="지도: 카카오맵(연결 예정)" />
    </section>
  );
}
