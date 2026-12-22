import type { Metadata } from "next";
import type { ReactNode } from "react";
import { BackLink } from "@/components/BackLink";
import { PageHeader } from "@/components/PageHeader";
import { SourceNote } from "@/components/SourceNote";
import { Card } from "@/components/ui/Card";
import { CAPTURE_RADIUS_M, CONTACT, REPORT_COORD_DECIMALS } from "@/lib/constants";
import { isPhotoCheckOn } from "@/lib/server/photo-check";

export const metadata: Metadata = { title: "개인정보와 위치 정보 안내" };

// 앱이 실제로 하는 일만 적어요. 기능을 바꾸면 이 글도 같이 고쳐주세요.
export default function PrivacyPage() {
  const ai = isPhotoCheckOn();
  return (
    <section className="space-y-4">
      <BackLink href="/me" label="내 정보" />
      <PageHeader title="개인정보와 위치 정보 안내" sub="2026년 12월 22일부터" />
      <p className="text-label leading-relaxed text-text">
        이 글은 앱을 만든 사람이 앱이 실제로 하는 일을 쉽게 풀어 쓴 안내예요. 법률 전문가의 검토를 받은 문서는 아니에요.
      </p>

      <Block title="저장하는 것">
        <li>도감 기록: 어떤 돌하르방을 언제 채웠는지, 내가 붙인 별명</li>
        <li>앱 카메라로 찍어 등록한 사진. 나만 볼 수 있게 보관해요.</li>
        <li>닉네임(정했을 때). 내 화면에만 보여요.</li>
        <li>로그인 없이 쓸 때: 도감을 이 기기와 이어주는 임의의 번호. 이름이나 연락처는 없어요.</li>
        <li>구글로 로그인할 때: 구글이 알려주는 이메일, 이름, 프로필 사진 주소. 같은 사람인지 확인하는 데만 써요.</li>
        <li>제보할 때: 적어준 내용, 사진, 돌하르방의 좌표. 누가 보냈는지는 제보에 적지 않고, 하루에 몇 번 보냈는지만 따로 세요.</li>
      </Block>

      <Block title="위치 정보">
        <li>위치는 동의한 뒤에만 써요. 내 정보 화면에서 언제든 동의를 취소할 수 있어요.</li>
        <li>
          사진을 등록할 때: 내 위치를 서버로 보내 돌하르방에서 {CAPTURE_RADIUS_M}m 안인지 확인하고 바로 버려요. <b className="text-basalt">내 좌표는 저장하지 않아요.</b>
        </li>
        <li>지도를 볼 때: 거리는 이 기기 안에서만 계산해요. 지도 그림은 OpenFreeMap에서 받아 와서, 보고 있는 지역이 어디쯤인지는 그쪽에 전달돼요.</li>
        <li>
          <b className="text-basalt">예외, 제보할 때:</b> 따로 동의하면 그 돌하르방의 좌표를 소수점 {REPORT_COORD_DECIMALS}자리(약 10m 단위)로 줄여서 저장해요.
        </li>
        <li>사진 파일에 숨어 있는 위치와 시간 정보는 저장하지 않아요.</li>
        <li>휴대폰 위치는 속일 수도 있어서, 이 확인은 재미를 위한 가벼운 확인이에요.</li>
      </Block>

      <Block title="함께 쓰는 서비스">
        <li>Supabase: 계정, 기록, 사진을 보관해요.</li>
        <li>Vercel: 앱을 인터넷에 보여줘요. 접속할 때 IP 주소 같은 접속 기록이 남을 수 있어요.</li>
        <li>구글 로그인: 로그인할 때만 써요.</li>
        <li>OpenFreeMap: 지도 그림을 보내줘요.</li>
        {ai && <li>구글 AI(Gemini): 등록할 사진에 돌하르방이 있는지 확인해요. 보내기 전에 화면에서 알려드려요. 위치와 이름은 보내지 않아요.</li>}
      </Block>

      <Block title="보관 기간과 지우는 방법">
        <li>도감 기록, 사진, 닉네임, 계정: 탈퇴할 때까지 보관해요.</li>
        <li>내 정보 → 회원탈퇴(또는 내 기록 모두 지우기)를 누르면 바로 지워져요.</li>
        <li>사진을 바꾸면 예전 사진은 지워져요.</li>
        <li>제보 내용과 사진은 도감을 고치는 데 필요해서 탈퇴해도 남아요. 나와 이어지는 정보는 없어요.</li>
        <li>로그인하지 않은 채로 브라우저 기록을 지우면 도감을 다시 찾을 수 없어요. 그때 남은 기록을 지우려면 문의해주세요.</li>
      </Block>

      <Block title="문의처">
        <li>{CONTACT || "아직 정하지 않았어요."}</li>
      </Block>
      <SourceNote />
    </section>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <h2 className="mb-3 text-body font-extrabold text-basalt">{title}</h2>
      <ul className="list-disc space-y-2 pl-5 text-label leading-relaxed text-text marker:text-line">{children}</ul>
    </Card>
  );
}
