import { DemoToggle } from "@/components/DemoToggle";
import { MyPage } from "@/components/me/MyPage";
import { PageHeader } from "@/components/PageHeader";
import { SourceNote } from "@/components/SourceNote";
import { isDemoModeAllowed } from "@/lib/env";
import { MAP_CREDIT } from "@/lib/map-config";

// 내 정보 화면: 닉네임, 구글 로그인, 제보, 개인정보 안내, 위치 권한, 데모 모드, 탈퇴
export default function MePage() {
  return (
    <section>
      <PageHeader title="내 정보" />
      <MyPage>{isDemoModeAllowed() && <DemoToggle />}</MyPage>
      <SourceNote extra={MAP_CREDIT} />
    </section>
  );
}
