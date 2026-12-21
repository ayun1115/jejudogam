/** 모든 화면 아래쪽에 들어가는 데이터 출처 표기 */
export function SourceNote({ extra }: { extra?: string }) {
  return (
    <p className="mt-10 text-center text-caption leading-relaxed text-text-soft">
      데이터 출처: 직접 수집 · 사용자 제보(관리자 승인 후 반영)
      {extra ? <> · {extra}</> : null}
    </p>
  );
}
