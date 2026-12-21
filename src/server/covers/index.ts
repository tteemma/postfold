import "server-only";
import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import sources from "./sources.json";

const bucket = process.env.S3_BUCKET;
const endpoint = process.env.S3_ENDPOINT;
const storage = bucket
  ? new S3Client({
      endpoint,
      forcePathStyle: Boolean(endpoint),
      maxAttempts: 2,
    })
  : null;

export async function readCover(postId: number) {
  const index = (postId - 1) % sources.length;
  const signal = AbortSignal.timeout(8000);
  if (storage) {
    const object = await storage.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: `covers/${index + 1}.webp`,
      }),
      { abortSignal: signal },
    );
    if (!object.Body || object.ContentType !== "image/webp")
      throw new Error("Invalid cover object");
    return object.Body.transformToWebStream();
  }
  // Standalone deployments can use the original CDN without S3 configuration.
  const response = await fetch(sources[index], {
    signal,
    next: { revalidate: 86400 },
  });
  if (
    !response.ok ||
    !response.body ||
    !response.headers.get("content-type")?.startsWith("image/webp")
  ) {
    throw new Error("Cover unavailable");
  }
  return response.body;
}
