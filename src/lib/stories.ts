// 하르방 이야기 모음. 글을 고치거나 더하려면 이 파일만 고치면 돼요.
// - line: 도감 위쪽 카드에 나오는 한 줄 (카드 높이가 고정이라 50자 안쪽으로)
// - more: 더보기 화면의 설명
// - kind: 기록(기록·조사로 알려진 것) / 속설(전해지는 말) / 여러 설(의견이 갈리는 것)
// 출처에서 확인한 내용만 적어요. 짐작한 내용은 넣지 않아요.

export const STORY_SOURCES = {
  ency: { label: "한국민족문화대백과", url: "https://encykorea.aks.ac.kr/Article/E0016155" },
  jibs: { label: "JIBS 제주방송 (2022)", url: "https://www.jibs.co.kr/news/articles/articlesDetail/27432" },
  seoul: { label: "서울신문 (2025)", url: "https://m.seoul.co.kr/news/2025/06/20/20250620020001" },
} as const;

export const STORY_GROUPS = ["이름", "역사", "생김새", "속설"] as const;

export type Story = {
  id: string;
  group: (typeof STORY_GROUPS)[number];
  kind: "기록" | "속설" | "여러 설";
  line: string;
  more: string;
  sources: ReadonlyArray<keyof typeof STORY_SOURCES>;
};

export const STORIES: readonly Story[] = [
  {
    id: "name",
    group: "이름",
    kind: "기록",
    line: "돌하르방은 제주말로 '돌 할아버지'라는 뜻이에요.",
    more: "'하르방'이 할아버지를 뜻하는 제주말이에요. 1971년 제주도 민속자료로 지정될 때 이 이름을 쓰면서 널리 굳어졌어요.",
    sources: ["ency", "seoul"],
  },
  {
    id: "kids",
    group: "이름",
    kind: "기록",
    line: "'돌하르방'은 원래 아이들이 부르던 이름이었어요.",
    more: "어린이들이 부르던 친근한 이름이 지금은 모두가 쓰는 이름이 되었어요.",
    sources: ["ency", "seoul"],
  },
  {
    id: "old-names",
    group: "이름",
    kind: "기록",
    line: "옛날에는 '우석목', '무석목', '옹중석'이라고도 불렀어요.",
    more: "이 가운데 '옹중석'은 옛 문헌에 적혀 있는 이름이에요.",
    sources: ["ency"],
  },
  {
    id: "guardian",
    group: "역사",
    kind: "기록",
    line: "돌하르방은 옛 제주의 세 고을, 성문 앞을 지키던 수호신이었어요.",
    more: "제주목, 정의현, 대정현의 성문 앞에 서서 성안의 안전을 지키는 역할을 했어요. 여기부터 성이라는 경계를 알리는 역할도 했어요.",
    sources: ["ency"],
  },
  {
    id: "year",
    group: "역사",
    kind: "여러 설",
    line: "1754년에 세웠다는 기록이 있지만, 확실하지는 않아요.",
    more: "1918년에 나온 책 《탐라기년》에 제주목사 김몽규가 1754년에 세웠다고 적혀 있어요. 하지만 150년 넘게 지난 뒤에 쓴 책이고, 세 고을 것을 모두 말하는지도 분명하지 않아요.",
    sources: ["ency", "jibs"],
  },
  {
    id: "origin",
    group: "역사",
    kind: "여러 설",
    line: "북쪽에서 왔을까, 남쪽에서 왔을까, 제주에서 태어났을까? 아직도 의견이 갈려요.",
    more: "몽골의 영향을 받았다는 설, 남쪽에서 들어온 문화의 영향이라는 설, 제주에서 스스로 생겨났다는 설이 맞서고 있어요.",
    sources: ["seoul"],
  },
  {
    id: "seoul",
    group: "역사",
    kind: "기록",
    line: "서울에도 제주에서 건너간 옛 돌하르방이 2기 있어요.",
    more: "옛 제주성 동문 밖에 있던 2기가 1960년대에 서울로 옮겨졌고, 지금은 국립민속박물관에 있어요.",
    sources: ["ency", "jibs", "seoul"],
  },
  {
    id: "missing",
    group: "역사",
    kind: "기록",
    line: "옛 돌하르방은 원래 48기였는데, 1기는 어디 있는지 몰라요.",
    more: "제주에 45기, 서울에 2기가 남아 있고 1기는 행방을 몰라요. 강원도 동해시 묵호항역에 제주에서 왔다고 전해지는 돌하르방이 있지만, 사라진 그 하르방인지는 조사가 더 필요하대요.",
    sources: ["seoul"],
  },
  {
    id: "height",
    group: "생김새",
    kind: "기록",
    line: "옛 제주목 하르방은 평균 키가 약 182cm, 대정현 하르방은 약 136cm예요.",
    more: "정의현 하르방은 평균 약 141cm예요. 잰 자료마다 조금씩 달라서, 제주목 187cm·대정현 134cm로 적은 기사도 있어요.",
    sources: ["ency", "jibs", "seoul"],
  },
  {
    id: "hands",
    group: "생김새",
    kind: "기록",
    line: "정의현 하르방은 주먹을 쥔 듯하고, 대정현 하르방은 손바닥을 편 모양이에요.",
    more: "고을마다 손 모양이 달라요. 하르방을 만나면 배 위에 올린 두 손을 자세히 살펴보세요.",
    sources: ["jibs", "seoul"],
  },
  {
    id: "nose",
    group: "속설",
    kind: "속설",
    line: "하르방의 코를 만지면 아들을 낳는다는 이야기가 전해져요.",
    more: "돌하르방에 얽힌 속설 가운데 가장 많이 알려진 이야기예요. 사실로 확인된 것은 아니에요.",
    sources: ["jibs"],
  },
  {
    id: "luck",
    group: "속설",
    kind: "속설",
    line: "귓불은 재물운, 눈은 명예운, 모자는 관운을 준다는 말도 있어요.",
    more: "관운은 높은 자리에 오르는 운을 말해요. 코 이야기처럼 재미로 전해지는 말이에요.",
    sources: ["jibs"],
  },
];

/** 도감 위쪽 카드가 다음 이야기로 넘어가는 시간 (8초) */
export const STORY_CARD_MS = 8000;

/** 방금 본 이야기를 빼고 하나를 골라요 */
export function pickStory(lastId: string | null, random: () => number = Math.random): Story {
  const pool = STORIES.filter((s) => s.id !== lastId);
  return pool[Math.floor(random() * pool.length)];
}
