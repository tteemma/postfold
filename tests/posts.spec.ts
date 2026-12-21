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

test("reading preferences, loaded covers and keyboard bookmarks", async ({
  page,
}) => {
  await page.goto("/");
  const lead = page.locator(".featured img");
  await expect
    .poll(() => lead.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0);
  await page.getByRole("button", { name: "Dark theme" }).click();
  await page.getByLabel("List view").click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.getByLabel("Dark theme")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByLabel("List view")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByLabel("Grid view").click();
  for (const id of [1, 2]) {
    const button = page.getByLabel("Save post " + id, { exact: true });
    await button.press("Space");
    await expect(button).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByText("Saved", { exact: true }).click();
  await expect(page.locator(".saved-feed .card")).toHaveCount(2);
  await page.getByLabel("Save post 2", { exact: true }).press("Space");
  await expect(page.getByLabel("Save post 1", { exact: true })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(
    page.getByRole("heading", { name: "Saved posts", exact: true }),
  ).toBeFocused();
  await expect(page.getByText("No saved posts yet")).toBeVisible();
});

test("a dropped connection on a direct post link recovers", async ({
  page,
}) => {
  test.skip(!!process.env.BASE_URL, "Uses the fixture's simulated disconnect");
  const response = await page.goto("/post-2");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", { name: "Post title 2" }),
  ).toBeVisible();
});

test("bookmarks stay in sync on the post, discussion and saved feed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/post-1");
  const toggle = page.getByRole("button", { name: "Save post 1", exact: true });
  await expect(toggle).toHaveText("Save");
  await toggle.click();
  await expect(toggle).toHaveText("Saved");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "View comments" }).click();
  await expect(page).toHaveURL(/\/post-1-comments$/);
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await page.getByRole("link", { name: "All posts", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await page.getByRole("link", { name: "Saved", exact: true }).click();
  await page.locator(".saved-feed .card a").click();
  await expect(page).toHaveURL(/\/post-1$/);
  await expect(toggle).toHaveText("Saved");
});

test("the server renders the post with Emotion styles before hydration", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL,
  });
  try {
    const page = await context.newPage();
    await page.goto("/post-1");
    await expect(page.locator("article")).toHaveCSS("max-width", "830px");
    await expect(page.locator("article h1")).toBeVisible();
    await expect(page.getByRole("link", { name: "View comments" })).toHaveCSS(
      "border-radius",
      "40px",
    );
  } finally {
    await context.close();
  }
});

test("compact reader, author and navigation at both ends of the feed", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/post-8");
  await expect(page.getByText(/Author 1/)).toBeVisible();
  await expect(page.locator("article p")).toHaveCSS("white-space", "normal");
  const cover = page.locator("article .cover");
  expect((await cover.boundingBox())!.height).toBeLessThanOrEqual(190);
  await expect(
    page.getByRole("link", { name: "View comments" }),
  ).toBeInViewport();
  await expect(
    page.getByRole("button", { name: "Save post 8" }),
  ).toBeInViewport();
  const next = page.getByRole("link", { name: "Next post" });
  const previous = page.getByRole("link", { name: "Previous post" });
  await next.click();
  await expect(page).toHaveURL(/\/post-9$/);
  await previous.click();
  await expect(page).toHaveURL(/\/post-8$/);
  await page.goto("/post-1");
  await expect(next).toHaveAttribute("href", "/post-2");
  await expect(previous).toHaveCount(0);
  const last = process.env.BASE_URL ? 100 : 25;
  await page.goto("/post-" + last);
  await expect(previous).toHaveAttribute("href", "/post-" + (last - 1));
  await expect(next).toHaveCount(0);
});

test("media endpoint returns cacheable WebP and rejects unrecognized keys", async ({
  request,
}) => {
  const response = await request.get("/api/covers/8");
  expect(response.status()).toBe(200);
  expect(response.headers()["content-type"]).toBe("image/webp");
  expect(response.headers()["cache-control"]).toContain("max-age=");
  expect((await response.body()).toString("ascii", 8, 12)).toBe("WEBP");
  expect((await request.get("/api/covers/bad-key")).status()).toBe(404);
  expect((await request.get("/covers/8.webp")).status()).toBe(404);
});

test("slow navigation keeps the card and then its preview until the reader image loads", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const card = page.locator('.card a[href="/post-8"]');
  await card.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      card.locator("img").evaluate((img: HTMLImageElement) => img.naturalWidth),
    )
    .toBeGreaterThan(0);

  const post = Promise.withResolvers<void>();
  const image = Promise.withResolvers<void>();
  await page.route(
    (url) => url.pathname === "/post-8",
    async (route) => {
      await post.promise;
      await route.continue();
    },
  );
  await page.route(
    (url) => url.searchParams.get("url") === "/api/covers/8",
    async (route) => {
      await image.promise;
      await route.continue();
    },
  );
  const status = page.getByRole("status", { name: "Loading page" });
  try {
    await card.click();
    await expect(status).toBeVisible();
    await expect(card).toBeInViewport();
    post.resolve();
    const cover = page.locator("article .cover");
    await expect(cover).toHaveCSS("background-image", /data:image/);
    await expect(status).toHaveCount(0);
    const box = await cover.boundingBox();
    image.resolve();
    await expect
      .poll(() =>
        cover
          .locator("img")
          .evaluate((img: HTMLImageElement) => img.naturalWidth),
      )
      .toBeGreaterThan(0);
    expect(await cover.boundingBox()).toEqual(box);
  } finally {
    post.resolve();
    image.resolve();
  }
});

test("reader and discussion share confirmed comments, replies and likes", async ({
  page,
}) => {
  test.skip(!!process.env.BASE_URL, "Uses the local comments fixture");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/post-1");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(page.getByRole("heading", { name: "5 comments" })).toBeVisible();
  await button("Sort by").click();
  await page.getByRole("button", { name: /Newest first/ }).click();
  const first = page.locator("section").first();
  await expect(first).toContainText("Comment 4");
  await first.getByRole("button", { name: /Like comment/ }).click();
  await first.getByRole("button", { name: "Reply" }).click();
  await first.getByLabel("Name").fill("Vera");
  await first.getByLabel("Email").fill("vera@example.org");
  await first.locator("textarea").fill("A reply");
  await button("Post reply").click();
  await expect(page.getByText("A reply")).toBeVisible();
  await button("All comments").click();
  await button("Without replies").click();
  await expect(page.locator("section")).toHaveCount(4);
  await button("Add a comment…").click();
  await page.getByLabel("Name").fill("Bob");
  await page.getByLabel("Email").fill("bob@example.org");
  await page.getByLabel("Comment", { exact: true }).fill("How about Monday?");
  await button("Post comment").click();
  await expect(first).toContainText("How about Monday?");
  await page.getByRole("link", { name: "View comments" }).click();
  await expect(page).toHaveURL(/post-1-comments$/);
  await expect(page.getByRole("heading", { name: "7 comments" })).toBeVisible();
  await expect(first).toContainText("Comment 4");
  await expect(
    first.getByRole("button", { name: /Like comment/ }),
  ).toHaveAttribute("aria-pressed", "true");
  await button("All comments").click();
  await button("With replies").click();
  await expect(page.locator("section")).toHaveCount(1);
  await button("1 reply").click();
  await expect(page.getByText("A reply")).toBeVisible();
  await button("With replies").click();
  await button("Contains questions").click();
  await expect(page.locator("section")).toHaveCount(1);
  await expect(first).toContainText("How about Monday?");
  expect(
    await page.evaluate(() => document.body.scrollWidth),
  ).toBeLessThanOrEqual(375);
});
