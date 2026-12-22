import { DemoToggle } from "@/components/DemoToggle";
import { PageHeader } from "@/components/PageHeader";
import { SourceNote } from "@/components/SourceNote";
import { Card } from "@/components/ui/Card";
import { MAP_CREDIT } from "@/lib/map-config";
import { isDemoModeAllowed } from "@/lib/env";
import { CAPTURE_RADIUS_M, REPORT_COORD_DECIMALS } from "@/lib/constants";

// 내 정보 화면: 닉네임·로그인(예정), 데모 모드, 위치 정보 처리 안내, 출처
export default function MePage() {
  return (
    <section className="space-y-4">
      <PageHeader title="내 정보" />

      <Card>
        <h2 className="text-body font-extrabold text-basalt">닉네임 · 카카오 로그인</h2>
        <p className="mt-1 text-label text-text">
          준비 중이에요. 로그인 없이도 쓸 수 있고, 카카오로 로그인하면 휴대폰을 바꿔도 도감이 남아요.
        </p>
      </Card>

      {isDemoModeAllowed() && <DemoToggle />}

      <Card className="text-label leading-relaxed text-text">
        <h2 className="mb-3 text-body font-extrabold text-basalt">위치 정보는 이렇게 써요</h2>
        <ul className="list-disc space-y-2 pl-5 marker:text-line">
          <li>위치는 동의하신 뒤에만 써요.</li>
          <li>
            도감을 채울 때: 사진을 올리는 순간 내 위치가 돌하르방에서 {CAPTURE_RADIUS_M}m 안인지
            서버가 확인하고, <b className="text-basalt">결과(성공/실패)만</b> 남겨요. 내 좌표는 저장하지 않아요.
          </li>
          <li>
            <b className="text-basalt">예외 — 제보하기:</b> 새 돌하르방 위치를 제보할 때, 이 용도에 따로
            동의하시면 그 돌하르방의 좌표를 소수점 {REPORT_COORD_DECIMALS}자리(약 10m 단위)로 줄여서 저장해요.
            누가 제보했는지와 좌표는 서로 다른 곳에 따로 저장해서 이어 볼 수 없어요.
          </li>
          <li>
            지도에서 거리를 잴 때: 내 위치는 이 기기 안에서만 계산하고 우리 서버로 보내지 않아요. 지도 그림은
            OpenFreeMap에서 받아 와서, 보고 있는 지역이 어디쯤인지는 그쪽에 전달돼요.
          </li>
          <li>사진 속 위치·시간 정보는 믿지 않고, 올릴 때 지워요.</li>
          <li>내가 찍은 사진은 기본적으로 나만 볼 수 있어요.</li>
          <li>솔직한 한계: 휴대폰 위치도 속일 수 있어서, 이 확인은 재미를 위한 가벼운 확인이에요.</li>
        </ul>
      </Card>

      <SourceNote extra={MAP_CREDIT} />
    </section>
  );
}
