import type { ReactNode } from "react";

/** 화면 맨 위 제목 */
export function PageHeader({ title, sub, right }: { title: string; sub?: ReactNode; right?: ReactNode }) {
  return (
    <header className="mb-6 flex items-end justify-between gap-4">
      <div>
        <h1 className="text-title font-extrabold text-basalt">{title}</h1>
        {sub && <p className="mt-1 text-label text-text-soft">{sub}</p>}
      </div>
      {right}
    </header>
  );
}
