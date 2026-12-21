import 'server-only';
import { S3Client } from '@aws-sdk/client-s3';

let client: S3Client | undefined;

/** Общий клиент для обложек и аватаров. Явный endpoint включает адресацию бакета в пути. */
export function objectStore() {
    const endpoint = process.env.S3_ENDPOINT;
    return (client ??= new S3Client({ endpoint, forcePathStyle: Boolean(endpoint), maxAttempts: 2 }));
}
