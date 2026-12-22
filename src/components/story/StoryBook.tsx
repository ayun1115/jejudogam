import { ChevronDown, ExternalLink } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Chip";
import { STORIES, STORY_GROUPS, STORY_SOURCES, type Story } from "@/lib/stories";

function StoryBody({ story }: { story: Story }) {
  return (
    <>
      <p className="break-keep text-body text-text">{story.more}</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 text-caption text-text-soft">
        <span>출처</span>
        {story.sources.map((key) => (
          <a
            key={key}
            href={STORY_SOURCES[key].url}
            target="_blank"
            rel="noreferrer"
            className="tap inline-flex items-center gap-1 font-bold underline underline-offset-2"
          >
            {STORY_SOURCES[key].label}
            <ExternalLink aria-label="새 창" size={12} strokeWidth={2.4} />
          </a>
        ))}
      </div>
    </>
  );
}

/** 이야기 모음: 방금 보던 이야기를 맨 위에 펼치고, 나머지는 주제별로 묶어요 */
export function StoryBook({ firstId }: { firstId: string | null }) {
  const first = STORIES.find((s) => s.id === firstId);
  return (
    <div className="space-y-8">
      {first && (
        <Card data-testid="story-first">
          <Badge>{first.kind}</Badge>
          <h2 className="mb-3 mt-3 break-keep text-heading font-extrabold text-basalt">{first.line}</h2>
          <StoryBody story={first} />
        </Card>
      )}
      {STORY_GROUPS.map((group) => {
        const list = STORIES.filter((s) => s.group === group && s !== first);
        if (list.length === 0) return null;
        return (
          <section key={group} aria-label={group} className="space-y-3">
            <h2 className="text-heading font-extrabold text-basalt">{group}</h2>
            {list.map((s) => (
              <details key={s.id} className="group rounded-card bg-surface shadow-soft">
                <summary className="tap flex cursor-pointer list-none items-center gap-3 rounded-card p-5 [&::-webkit-details-marker]:hidden">
                  <span className="flex-1 break-keep text-body font-bold text-basalt">{s.line}</span>
                  <span className="shrink-0">
                    <Badge>{s.kind}</Badge>
                  </span>
                  <ChevronDown
                    aria-hidden
                    size={18}
                    strokeWidth={2.4}
                    className="shrink-0 text-text-soft transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="px-5 pb-3">
                  <StoryBody story={s} />
                </div>
              </details>
            ))}
          </section>
        );
      })}
    </div>
  );
}
