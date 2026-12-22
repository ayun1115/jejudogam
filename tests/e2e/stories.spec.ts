import { expect, test } from "@playwright/test";
import { STORIES, STORY_CARD_MS } from "../../src/lib/stories";

test("이야기 카드가 시간이 지나면 저절로 넘어가고, 누르고 있으면 멈춘다", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  const card = page.getByTestId("story-card");
  const line = card.locator("p");
  await expect(line).not.toBeEmpty();
  await expect(page.getByTestId("progress")).toBeVisible();
  // 버튼과 링크는 없어요
  await expect(card.getByRole("button")).toHaveCount(0);
  await expect(card.getByRole("link")).toHaveCount(0);
  await page.screenshot({ path: "test-results/story-card.png" });

  const first = await line.innerText();
  await page.clock.runFor(STORY_CARD_MS);
  await expect(line).not.toHaveText(first);
  const second = await line.innerText();
  await page.clock.runFor(STORY_CARD_MS);
  await expect(line).not.toHaveText(second);

  // 올려 둔 동안에는 그대로, 떼면 다시 넘어가요
  await card.hover();
  const held = await line.innerText();
  await page.clock.runFor(STORY_CARD_MS * 3);
  await expect(line).toHaveText(held);
  await page.mouse.move(5, 5);
  await page.clock.runFor(STORY_CARD_MS);
  await expect(line).not.toHaveText(held);
});

test("이야기 모음 화면은 주소로 열면 이어 읽을 수 있다", async ({ page }) => {
  const picked = STORIES[0];
  await page.goto(`/stories?id=${picked.id}`);
  const first = page.getByTestId("story-first");
  await expect(first).toContainText(picked.line);
  await expect(first.getByRole("link").first()).toHaveAttribute("href", /^https:/);
  await expect(page.locator("details")).toHaveCount(STORIES.length - 1);
  const other = page.locator("details").first();
  await other.locator("summary").click();
  await expect(other.getByText("출처")).toBeVisible();
});

test("어떤 이야기가 나와도 카드 높이가 같다", async ({ page }) => {
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    const line = page.getByTestId("story-card").locator("p");
    await expect(line).not.toBeEmpty();
    const tooTall = await line.evaluate((p, lines) => {
      const base = parseFloat(getComputedStyle(p).minHeight);
      return lines.filter((t) => ((p.textContent = t), p.getBoundingClientRect().height > base + 1));
    }, STORIES.map((s) => s.line));
    expect(tooTall, `${width}px`).toEqual([]);
  }
});
