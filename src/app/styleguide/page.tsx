import type { ReactNode } from "react";
import type { Metadata } from "next";
import { Camera, ImageUp, MapPin, Navigation } from "lucide-react";
import { Logo } from "@/components/Logo";
import { PageHeader } from "@/components/PageHeader";
import { StateView } from "@/components/StateView";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Chip";
import { Card } from "@/components/ui/Card";
import { DexSlot } from "@/components/ui/DexSlot";
import { TextArea, TextField } from "@/components/ui/Field";
import { Notice } from "@/components/ui/Notice";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { StyleguidePlayground } from "./Playground";
import { brand, colors } from "@/lib/tokens";

export const metadata: Metadata = { title: `디자인 시스템 · ${brand.name}` };

// 색 견본: 이름, 값, 쓰는 곳, 대비(글자색일 때)
const SWATCHES: Array<{ name: string; cls: string; hex: string; use: string; contrast?: string; dark?: boolean }> = [
  { name: "ivory", cls: "bg-ivory", hex: colors.ivory, use: "바탕 (로고 배경색)" },
  { name: "surface", cls: "bg-surface", hex: colors.surface, use: "카드" },
  { name: "muted", cls: "bg-muted", hex: colors.muted, use: "연한 칸·눌린 상태" },
  { name: "line", cls: "bg-line", hex: colors.line, use: "옅은 선·빈 화면 그림" },
  { name: "text-soft", cls: "bg-text-soft", hex: colors.textSoft, use: "연한 글자", contrast: "아이보리 위 4.93", dark: true },
  { name: "text", cls: "bg-text", hex: colors.text, use: "본문 글자", contrast: "아이보리 위 7.96", dark: true },
  { name: "basalt", cls: "bg-basalt", hex: colors.basalt, use: "제목·주요 버튼·아이콘 (로고 색)", contrast: "아이보리 위 11.88", dark: true },
  { name: "persimmon", cls: "bg-persimmon", hex: colors.persimmon, use: "진행률·발견 순간 (로고 슬로건 색)", contrast: "큰 글자 전용 3.06", dark: true },
  { name: "persimmon-deep", cls: "bg-persimmon-deep", hex: colors.persimmonDeep, use: "주황 작은 글씨", contrast: "아이보리 5.05 · 주황칩 4.52", dark: true },
  { name: "persimmon-soft", cls: "bg-persimmon-soft", hex: colors.persimmonSoft, use: "주황 칩·알림 바탕" },
  { name: "error", cls: "bg-error", hex: colors.error, use: "오류 (아이콘+글자 함께)", contrast: "아이보리 위 5.87", dark: true },
  { name: "me", cls: "bg-me", hex: colors.me, use: "지도의 내 위치에만", contrast: "도형 전용 3.99", dark: true },
  { name: "me-deep", cls: "bg-me-deep", hex: colors.meDeep, use: "내 위치 말풍선·배낭", contrast: "아이보리 위 6.88", dark: true },
];

const TYPE = [
  { cls: "text-display font-extrabold", name: "display · 28/36 · 800", sample: "혼저옵서예" },
  { cls: "text-title font-extrabold", name: "title · 22/30 · 800", sample: "제주도감" },
  { cls: "text-heading font-extrabold", name: "heading · 18/26 · 800", sample: "12/40 수집" },
  { cls: "text-body font-medium", name: "body · 16/24 · 500", sample: "구역 안에서 돌하르방을 찾아 찍어보세요." },
  { cls: "text-label font-bold", name: "label · 14/20 · 700", sample: "사진 찍기" },
  { cls: "text-caption font-semibold", name: "caption · 14/20 · 600", sample: "데이터 출처: 직접 수집" },
];

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 py-6">
      <div>
        <h2 className="text-heading font-extrabold text-basalt">{title}</h2>
        {note && <p className="mt-1 text-label text-text-soft">{note}</p>}
      </div>
      {children}
    </section>
  );
}

export default function StyleguidePage() {
  return (
    <div>
      <PageHeader title="디자인 시스템" sub="제주도감 화면에 쓰는 색·글자·부품을 한 장에 모았어요." />

      <Section title="로고" note="첨부해 주신 원본 이미지를 그대로 써요. (public/brand/logo-horizontal.webp)">
        <Card className="overflow-hidden p-0">
          <Logo width={440} priority />
        </Card>
        <div className="text-center">
          <p className="text-display font-extrabold text-basalt">{brand.greeting}</p>
          <p className="mt-1 text-body font-extrabold text-persimmon">{brand.slogan}</p>
          <p className="mt-1 text-label text-text-soft">{brand.greetingSub}</p>
        </div>
      </Section>

      <Section title="색" note="평소엔 아이보리+현무암, 주황은 발견하고 채우는 순간에만. 숫자는 글자/배경 대비(4.5 이상이면 작은 글씨 OK).">
        <div className="grid grid-cols-2 gap-3">
          {SWATCHES.map((s) => (
            <div key={s.name} className="overflow-hidden rounded-card bg-surface shadow-soft">
              <div className={`h-16 ${s.cls} ${s.name === "surface" ? "border-b border-muted" : ""}`} />
              <div className="space-y-0.5 p-3">
                <p className="text-label font-extrabold text-basalt">{s.name}</p>
                <p className="font-mono text-caption text-text-soft">{s.hex}</p>
                <p className="text-caption text-text">{s.use}</p>
                {s.contrast && <p className="text-caption font-bold text-text-soft">대비 {s.contrast}</p>}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section title="글자" note="Pretendard, 굵기 500~800">
        <Card className="space-y-4">
          {TYPE.map((t) => (
            <div key={t.name}>
              <p className="text-caption font-semibold text-text-soft">{t.name}</p>
              <p className={`${t.cls} text-basalt`}>{t.sample}</p>
            </div>
          ))}
        </Card>
      </Section>

      <Section title="간격 · 둥글기 · 그림자" note="간격은 4px 단위. 카드 24px, 버튼·입력창 16px, 칩·배지는 완전히 둥글게.">
        <div className="flex items-end gap-3">
          {[1, 2, 3, 4, 6, 8].map((n) => (
            <div key={n} className="flex flex-col items-center gap-1">
              <div className="w-4 rounded-full bg-basalt" style={{ height: n * 4 }} />
              <span className="text-caption text-text-soft">{n * 4}</span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-3 text-center text-caption font-bold text-text">
          <div className="rounded-card bg-surface p-4 shadow-soft">카드 24</div>
          <div className="rounded-button bg-surface p-4 shadow-soft">버튼 16</div>
          <div className="rounded-full bg-surface p-4 shadow-soft">칩 둥글게</div>
          <div className="col-span-3 grid grid-cols-2 gap-3">
            <div className="rounded-card bg-surface p-5 shadow-soft">shadow-soft</div>
            <div className="rounded-card bg-surface p-5 shadow-lift">shadow-lift</div>
          </div>
        </div>
      </Section>

      <Section title="버튼" note="주요 버튼은 현무암 바탕 + 아이보리 글자. 주황 바탕 버튼은 쓰지 않아요.">
        <div className="space-y-3">
          <Button full size="lg" icon={<Camera aria-hidden size={20} strokeWidth={2.4} />}>
            사진 찍기
          </Button>
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" icon={<ImageUp aria-hidden size={18} strokeWidth={2.4} />}>
              갤러리
            </Button>
            <Button variant="ghost">나중에</Button>
          </div>
          <Button full disabled>
            위치 확인 중이에요
          </Button>
        </div>
      </Section>

      <Section title="칩 · 배지 · 토글" note="칩은 눌러서 선택해 보세요.">
        <StyleguidePlayground part="chips" />
        <div className="flex flex-wrap gap-2">
          <Badge>직접 수집</Badge>
          <Badge>사용자 제보</Badge>
          <Badge tone="found">수집 완료</Badge>
          <Badge tone="demo">데모</Badge>
          <Badge>예시</Badge>
        </div>
        <StyleguidePlayground part="toggle" />
      </Section>

      <Section title="진행 막대">
        <Card>
          <ProgressBar value={12} max={40} />
        </Card>
      </Section>

      <Section title="입력창">
        <Card className="space-y-4">
          <TextField label="이름" placeholder="예: 바다하르방 (예시)" hint="2~30자" />
          <TextField label="닉네임" defaultValue="!" error="한글, 영문, 숫자, 공백만 쓸 수 있어요." />
          <TextArea label="메모" placeholder="찾은 날의 기억을 남겨보세요." />
        </Card>
      </Section>

      <Section title="알림">
        <div className="space-y-3">
          <Notice title="이 근처 어딘가에 있어요">주변을 둘러보고 돌하르방을 찾아 찍어보세요.</Notice>
          <Notice tone="found" title="새 돌하르방을 채웠어요">도감 12/40</Notice>
          <Notice tone="error" title="아직 멀어요, 더 가까이 가보세요">돌하르방까지 약 120m 남았어요.</Notice>
          <Notice tone="offline" title="오프라인이에요">연결되면 사진을 올릴 수 있어요.</Notice>
        </div>
      </Section>

      <Section title="도감 칸" note="못 찾은 칸은 진한 실루엣 + ???, 채운 칸은 카드를 채우는 내 사진(여기선 예시 그림) + 이름. 기본 실루엣은 로고의 돌하르방 모양을 그대로 따왔어요.">
        <div className="grid grid-cols-3 gap-3">
          <DexSlot no="001" />
          <DexSlot no="001" silhouette="knives" />
          <DexSlot no="002" name="예시 하르방" photoSrc="/examples/example-photo.svg" />
          <StyleguidePlayground part="slot" />
        </div>
        <StyleguidePlayground part="replay" />
      </Section>

      <Section title="거리 표시">
        <Card className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-full bg-muted text-basalt">
            <Navigation aria-hidden size={20} strokeWidth={2.4} />
          </span>
          <div className="flex-1">
            <p className="text-label font-bold text-basalt">가장 가까운 곳</p>
            <p className="text-caption text-text-soft">예시 데이터</p>
          </div>
          <p className="text-heading font-extrabold text-basalt">
            850<span className="text-label">m</span>
          </p>
        </Card>
        <Card className="flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-full bg-persimmon-soft text-persimmon-deep">
            <MapPin aria-hidden size={20} strokeWidth={2.4} />
          </span>
          <p className="flex-1 text-label font-bold text-basalt">채운 돌하르방은 정확한 핀으로</p>
        </Card>
      </Section>

      <Section title="상태 화면">
        <div className="space-y-3">
          <StateView kind="loading" title="불러오는 중이에요" />
          <StateView kind="empty" title="아직 채운 칸이 없어요" description="특징 힌트를 읽고 가까운 곳부터 찾아보세요." />
          <StateView kind="error" title="사진을 올리지 못했어요" description="잠시 후 다시 시도해주세요." />
          <StateView kind="offline" title="오프라인이에요" description="인터넷에 연결되면 다시 볼 수 있어요." />
        </div>
      </Section>

      <Section title="탭 바" note="화면 맨 아래에 있는 것이 실제 탭 바예요.">
        <p className="text-label text-text">도감 · 지도 · 제보 · 내 정보. 선택된 탭은 굵은 글자와 연한 배경으로 표시돼요.</p>
      </Section>
    </div>
  );
}
