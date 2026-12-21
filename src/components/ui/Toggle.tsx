"use client";

import { useId } from "react";
import { cx } from "@/lib/cx";

/** 켜기/끄기 스위치 (카드 한 줄) */
export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-center justify-between gap-4 rounded-card bg-surface p-5 shadow-soft">
      <div>
        <p id={id} className="text-body font-extrabold text-basalt">
          {label}
        </p>
        {description && <p className="mt-1 text-label text-text">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        onClick={() => onChange(!checked)}
        className={cx(
          "tap relative h-11 w-[72px] shrink-0 rounded-full transition-colors",
          checked ? "bg-basalt" : "bg-line",
        )}
      >
        <span
          className={cx(
            "absolute top-1 size-9 rounded-full bg-surface shadow-soft transition-[left]",
            checked ? "left-[32px]" : "left-1",
          )}
        />
      </button>
    </div>
  );
}
