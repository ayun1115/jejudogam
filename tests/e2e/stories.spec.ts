import { expect, test } from "@playwright/test";
import { STORIES } from "../../src/lib/stories";

test("이야기 카드가 바뀌고, 더보기에서 이어 읽을 수 있다", async ({ page }) => {
  await page.goto("/");
  const card = page.getByTestId("story-card");
  const line = card.locator("p");
  await expect(line).not.toBeEmpty();

  const before = await line.innerText();
  await card.getByRole("button", { name: "다른 이야기" }).click();
  await expect(line).not.toHaveText(before);
  await expect(page.getByTestId("progress")).toBeVisible();
  await page.screenshot({ path: "test-results/story-card.png" });

  const current = await line.innerText();
  await card.getByRole("link", { name: "하르방 이야기 더보기" }).click();
  const first = page.getByTestId("story-first");
  await expect(first).toContainText(current);
  await expect(first.getByRole("link").first()).toHaveAttribute("href", /^https:/);

  // 나머지 이야기는 눌러서 펼쳐요
  await expect(page.locator("details")).toHaveCount(STORIES.length - 1);
  const other = page.locator("details").first();
  await other.locator("summary").click();
  await expect(other.getByText("출처")).toBeVisible();
  await page.screenshot({ path: "test-results/stories.png", fullPage: true });

  // 도감으로 돌아오면 새 이야기
  await page.getByRole("link", { name: "도감", exact: true }).first().click();
  await expect(card).toBeVisible();
  await expect(line).not.toHaveText(current);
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
