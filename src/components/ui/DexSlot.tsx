import { cx } from "@/lib/cx";
import { HarubangPhoto, HarubangSilhouette } from "./Harubang";
import { Stamp } from "./Stamp";

export type DexSlotProps = {
  no: string;
  /** 채운 칸이면 이름과 사진 */
  name?: string;
  photoSrc?: string;
  /** 방금 채웠으면 도장 효과 */
  justFilled?: boolean;
  onClick?: () => void;
};

/** 도감 한 칸: 못 채우면 연한 실루엣 + 물음표, 채우면 내 사진 */
export function DexSlot({ no, name, photoSrc, justFilled, onClick }: DexSlotProps) {
  const filled = Boolean(name && photoSrc);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={filled ? `${no}번 ${name}, 수집함` : `${no}번, 아직 못 찾음`}
      className={cx(
        "tap relative flex w-full flex-col items-center gap-2 rounded-card bg-surface px-3 pb-3 pt-4 shadow-soft",
        "transition-transform active:scale-[0.97]",
        justFilled && "animate-pop-in",
      )}
    >
      <span className="absolute left-3 top-3 text-caption font-bold text-text-soft">{no}</span>
      <div className="relative w-[56%]">
        {filled ? (
          <HarubangPhoto src={photoSrc!} alt={`내가 찍은 ${name}`} />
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
        {justFilled && (
          <div className="absolute -right-3 -top-2">
            <Stamp small />
          </div>
        )}
      </div>
      <p className={cx("text-label font-extrabold", filled ? "text-basalt" : "text-text-soft")}>
        {filled ? name : "???"}
      </p>
    </button>
  );
}
