import "server-only";
import type { ZodType } from "zod";

const timeoutMs = 10_000;
const origin =
  process.env.POSTS_ORIGIN || "https://jsonplaceholder.typicode.com";

async function decode<T>(response: Response, schema: ZodType<T>): Promise<T> {
  if (!response.ok) throw new Error("JSONPlaceholder: " + response.status);
  return schema.parse(await response.json());
}

export async function readJson<T>(
  path: string,
  schema: ZodType<T>,
): Promise<T | null> {
  const signal = AbortSignal.timeout(timeoutMs);
  const read = () =>
    fetch(origin + path, { signal, next: { revalidate: 300 } });
  const response = await read().catch((error) => {
    // Share one timeout across both attempts. Never replay a write.
    if (signal.aborted || !(error instanceof TypeError)) throw error;
    return read();
  });
  return response.status === 404 ? null : decode(response, schema);
}

export async function postJson<T>(
  path: string,
  body: object,
  schema: ZodType<T>,
): Promise<T> {
  const response = await fetch(origin + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  return decode(response, schema);
}
