// @vitest-environment node

import { afterEach, expect, test, vi } from "vitest";
import { publish } from "./actions";
import { getComments } from "./index";

vi.mock("server-only", () => ({}));

afterEach(() => {
  vi.unstubAllGlobals();
});

const fields = { name: "Reader", email: "reader@example.org", body: "Hello" };
function form() {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

test("a dropped comments request retries once with the same deadline", async () => {
  const comments = [{ ...fields, id: 1 }];
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(new TypeError("Network error"))
    .mockResolvedValueOnce(Response.json(comments));
  vi.stubGlobal("fetch", fetch);
  expect(await getComments(9)).toEqual(comments);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(fetch.mock.calls[0][1].signal).toBe(fetch.mock.calls[1][1].signal);
});

test("publish only forwards valid fields and uses the API response id", async () => {
  const fetch = vi
    .fn()
    .mockResolvedValue(Response.json({ id: 501 }, { status: 201 }));
  vi.stubGlobal("fetch", fetch);
  const data = form();
  data.set("body", "  Hello  ");
  data.set("postId", "123");
  expect(await publish(9, data)).toEqual({ ...fields, id: 501 });
  const [url, options] = fetch.mock.calls[0];
  expect(url).toMatch(/\/posts\/9\/comments$/);
  expect(options.method).toBe("POST");
  expect(JSON.parse(options.body)).toEqual(fields);
});

test("invalid post, email and whitespace-only comments never reach the API", async () => {
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  expect(await publish(0, form())).toBeNull();
  const data = form();
  data.set("email", "invalid");
  expect(await publish(1, data)).toBeNull();
  data.set("email", fields.email);
  data.set("body", "   ");
  expect(await publish(1, data)).toBeNull();
  expect(fetch).not.toHaveBeenCalled();
});

test("a failed write is not repeated", async () => {
  const fetch = vi.fn().mockRejectedValue(new TypeError("Network error"));
  vi.stubGlobal("fetch", fetch);
  expect(await publish(1, form())).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});
