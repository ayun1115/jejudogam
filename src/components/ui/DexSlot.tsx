import Link from "next/link";
import { cx } from "@/lib/cx";
import type { SilhouetteKind } from "@/lib/dex";
import { MysteryHarubang } from "./Harubang";
import { PhotoImage } from "./PhotoImage";

export type DexSlotProps = {
  no: string;
  /** 이름이 있으면 채운 칸이에요 */
  name?: string;
  /** 내 사진 주소 (불러오지 못했으면 null) */
  photoSrc?: string | null;
  /** 아직 못 찾았을 때 보여줄 전용 실루엣 (없으면 기본 하르방) */
  silhouette?: SilhouetteKind;
  /** 못 찾은 칸 아래에 보여줄 짧은 힌트들 */
  hints?: string[];
  /** 방금 채웠으면 톡 나타나는 효과 */
  justFilled?: boolean;
  /** 누르면 갈 곳 (없으면 누를 수 없는 견본) */
  href?: string;
};

/** 도감 한 칸: 못 채우면 진한 실루엣 + ???, 채우면 실루엣 대신 카드를 채우는 내 사진 + 이름 */
export function DexSlot({ no, name, photoSrc, silhouette, hints = [], justFilled, href }: DexSlotProps) {
  const filled = name !== undefined;
  const className = cx(
    "tap relative flex h-full w-full flex-col items-center gap-2 overflow-hidden rounded-card bg-surface pb-3 shadow-soft",
    href && "transition-transform active:scale-[0.97]",
    justFilled && "animate-pop-in",
  );
  const body = (
    <>
      {filled ? (
        <div className="relative aspect-[7/8] w-full flex-1 bg-muted" data-testid="slot-photo">
          <PhotoImage src={photoSrc ?? null} alt="" />
          <span className="absolute bottom-2 left-2 rounded-full bg-surface px-2 py-0.5 text-caption font-bold text-text">
            {no}
          </span>
        </div>
      ) : (
        <>
          <span className="absolute left-3 top-3 text-caption font-bold text-text-soft">{no}</span>
          <div className="w-[54%] pt-8">
            <MysteryHarubang kind={silhouette} />
          </div>
        </>
      )}
      <p
        className={cx(
          "line-clamp-2 w-full break-words px-2 text-center text-label font-extrabold",
          filled ? "text-basalt" : "text-text-soft",
        )}
      >
        {filled ? name : "???"}
      </p>
      {!filled && hints.length > 0 && (
        <p className="-mt-1 w-full px-1 text-center text-caption text-text-soft" data-testid="slot-hints">
          {hints.map((h) => (
            <span key={h} className="block break-keep">
              {h}
            </span>
          ))}
        </p>
      )}
    </>
  );
  const label = filled ? `${no}번 ${name}, 수집함` : [`${no}번, 아직 못 찾음`, ...hints].join(", ");

  return href ? (
    <Link href={href} aria-label={label} className={className}>
      {body}
    </Link>
  ) : (
    <div role="img" aria-label={label} className={className}>
      {body}
    </div>
  );
}
