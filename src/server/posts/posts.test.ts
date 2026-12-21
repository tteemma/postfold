// @vitest-environment node

import { afterEach, expect, test, vi } from "vitest";
import { getPost, getPostNeighbors, pageOfPosts } from "./index";
import { loadMore } from "./actions";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("Not found");
  },
}));

afterEach(() => {
  vi.unstubAllGlobals();
});

const posts = Array.from({ length: 13 }, (_, i) => ({
  id: i + 13,
  userId: 2,
  title: "Title",
  body: "Body",
}));

test("the thirteenth post signals another page but is not included", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json(posts));
  vi.stubGlobal("fetch", fetch);
  expect(await loadMore(12)).toEqual({
    status: "ok",
    page: { posts: posts.slice(0, 12), more: true },
  });
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/\/posts\?_start=12&_limit=13$/),
    expect.anything(),
  );
});

test("a final page of exactly twelve posts hides Show More", async () => {
  const last = posts.slice(0, 12);
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json(last)));
  expect(await pageOfPosts(12)).toEqual({ posts: last, more: false });
});

test("invalid offsets are rejected before any network call", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect(await loadMore(-1)).toEqual({ status: "invalid" });
  expect(await loadMore(2.5)).toEqual({ status: "invalid" });
  expect(fetch).not.toHaveBeenCalled();
});

test("an unknown post becomes a route-level 404", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 404 })),
  );
  await expect(getPost(9999)).rejects.toThrow("Not found");
});

test("malformed data is reported as a failed page, not the end of the feed", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json([{ id: 1 }])));
  expect(await loadMore(0)).toEqual({ status: "unavailable" });
});

test("navigation uses the adjacent records in a three-post window", async () => {
  const fetch = vi.fn().mockResolvedValue(Response.json(posts.slice(0, 3)));
  vi.stubGlobal("fetch", fetch);
  expect(await getPostNeighbors(14)).toEqual({ previous: 13, next: 15 });
  expect(fetch).toHaveBeenCalledWith(
    expect.stringMatching(/_start=12&_limit=3$/),
    expect.anything(),
  );
});
test("unavailable neighbours don't prevent reading a post", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response(null, { status: 503 })),
  );
  expect(await getPostNeighbors(8)).toEqual({ previous: null, next: null });
});

test("concurrent readers share one GET per post or page with a five-minute TTL", async () => {
  const fetch = vi.fn(async (url: string, _options: RequestInit) =>
    Response.json(url.endsWith("/posts/13") ? posts[0] : posts),
  );
  vi.stubGlobal("fetch", fetch);
  const [first, second, page, repeat] = await Promise.all([
    getPost(13),
    getPost(13),
    pageOfPosts(12),
    pageOfPosts(12),
  ]);
  expect(first).toEqual(posts[0]);
  expect(second).toEqual(first);
  expect(page.posts).toEqual(posts.slice(0, 12));
  expect(repeat).toEqual(page);
  expect(fetch).toHaveBeenCalledTimes(2);
  for (const call of fetch.mock.calls) {
    expect(call[1]).toMatchObject({ next: { revalidate: 300 } });
  }
});

test("a failed shared read can be retried immediately", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(Response.json(posts[0]));
  vi.stubGlobal("fetch", fetch);
  await expect(Promise.all([getPost(13), getPost(13)])).rejects.toThrow("503");
  expect(await getPost(13)).toEqual(posts[0]);
  expect(fetch).toHaveBeenCalledTimes(2);
});
