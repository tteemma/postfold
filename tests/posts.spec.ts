import { test, expect } from "@playwright/test";

test("pagination, bookmarks and reading", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator(".card");
  await expect(cards).toHaveCount(12);
  await page.getByText("Show More").click();
  await expect(cards).toHaveCount(24);
  await expect(cards.nth(12).locator("a")).toHaveAttribute("href", "/post-13");
  await page.getByLabel("Save post 1", { exact: true }).click();
  await page.getByText("Saved", { exact: true }).click();
  await expect(cards).toHaveCount(1);
  await cards.first().locator("a").click();
  await expect(page).toHaveURL(/\/post-1$/);
  await expect(page.locator("article p")).toContainText("quia et suscipit");
  await page.getByText("View comments").click();
  await expect(page).toHaveURL(/\/post-1-comments$/);
});
test("mobile deep link and confirmed write", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/post-1-comments");
  await expect(page.locator("section")).toHaveCount(5);
  await page.getByLabel("Name").fill("Demo");
  await page.getByLabel("Email").fill("demo@example.org");
  await page.getByLabel("Comment", { exact: true }).fill("Playwright comment");
  await page.getByText("Post comment", { exact: true }).click();
  await expect(page.locator("section")).toHaveCount(6);
  await expect(page.locator("section").first()).toContainText(
    "Playwright comment",
  );
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
test("strict URLs", async ({ request }) => {
  for (const path of [
    "/post-0",
    "/post-01",
    "/post-1-extra",
    "/posts/1",
    "/post-9999",
  ]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test("last page and failed submission preserve state", async ({ page }) => {
  test.skip(!!process.env.BASE_URL, "Uses fixture-specific responses");
  await page.goto("/");
  const more = page.getByText("Show More");
  await more.click();
  await expect(page.locator(".card")).toHaveCount(24);
  await more.click();
  await expect(page.locator(".card")).toHaveCount(25);
  await expect(more).toHaveCount(0);
  await page.goto("/post-1-comments");
  await page.getByLabel("Name").fill("Demo");
  await page.getByLabel("Email").fill("demo@example.org");
  await page.locator("textarea").fill("fail");
  await page.getByText("Post comment", { exact: true }).click();
  await expect(page.getByText(/Could not post/)).toBeVisible();
  await expect(page.locator("textarea")).toHaveValue("fail");
  await expect(page.locator("section")).toHaveCount(5);
});
