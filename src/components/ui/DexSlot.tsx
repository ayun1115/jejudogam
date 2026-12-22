import Link from "next/link";
import { cx } from "@/lib/cx";
import { HarubangPhoto, HarubangSilhouette } from "./Harubang";

export type DexSlotProps = {
  no: string;
  /** 이름이 있으면 채운 칸이에요 */
  name?: string;
  /** 내 사진 주소 (불러오지 못했으면 null) */
  photoSrc?: string | null;
  /** 방금 채웠으면 톡 나타나는 효과 */
  justFilled?: boolean;
  /** 누르면 갈 곳 (없으면 누를 수 없는 견본) */
  href?: string;
};

/** 도감 한 칸: 못 채우면 희미한 실루엣 + ???, 채우면 내 사진 + 이름 */
export function DexSlot({ no, name, photoSrc, justFilled, href }: DexSlotProps) {
  const filled = name !== undefined;
  const className = cx(
    "tap relative flex h-full w-full flex-col items-center gap-2 rounded-card bg-surface px-2 pb-3 pt-8 shadow-soft",
    href && "transition-transform active:scale-[0.97]",
    justFilled && "animate-pop-in",
  );
  const body = (
    <>
      <span className="absolute left-3 top-3 text-caption font-bold text-text-soft">{no}</span>
      <div className="w-[62%]">
        {filled ? (
          <HarubangPhoto src={photoSrc ?? null} alt="" />
        ) : (
          <HarubangSilhouette className="bg-line">
            <span
              aria-hidden
              className="absolute inset-x-0 top-[27%] text-center text-[2.6rem] font-extrabold leading-none text-surface"
            >
              ?
            </span>
          </HarubangSilhouette>
        )}
      </div>
      <p
        className={cx(
          "line-clamp-2 w-full break-words text-center text-label font-extrabold",
          filled ? "text-basalt" : "text-text-soft",
        )}
      >
        {filled ? name : "???"}
      </p>
    </>
  );
  const label = filled ? `${no}번 ${name}, 수집함` : `${no}번, 아직 못 찾음`;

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
