import type { ReactNode } from "react";

/** 화면 맨 위 제목 */
export function PageHeader({
  title,
  sub,
  left,
  right,
}: {
  title: string;
  sub?: ReactNode;
  /** 제목 왼쪽 그림 (도감 화면의 로고) */
  left?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div className="flex items-center gap-3">
        {left}
        <div>
          <h1 className="text-title font-extrabold text-basalt">{title}</h1>
          {sub && <p className="mt-1 text-label text-text-soft">{sub}</p>}
        </div>
      </div>
      {right}
    </header>
  );
}
