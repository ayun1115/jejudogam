/** 찾기 전에 보여주는 특징 힌트. 이름과 위치는 알려주지 않아요. */
export function FeatureHint({ text }: { text: string }) {
  return (
    <div data-testid="feature-hint" className="w-full rounded-button bg-muted px-4 py-3 text-left">
      <p className="text-label font-extrabold text-basalt">특징 힌트</p>
      <p className="mt-1 text-body text-text">{text}</p>
    </div>
  );
}
