import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  HeadObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';
import { Readable } from 'node:stream';
import { env } from './env';

let cached: S3Client | undefined;

export function s3(): S3Client {
  if (cached) return cached;
  const e = env();
  cached = new S3Client({
    endpoint: e.S3_ENDPOINT,
    region: e.S3_REGION,
    credentials: {
      accessKeyId: e.S3_ACCESS_KEY,
      secretAccessKey: e.S3_SECRET_KEY,
    },
    forcePathStyle: e.S3_FORCE_PATH_STYLE,
  });
  return cached;
}

export const PREFIX = {
  inputs: 'inputs',
  outputs: 'outputs',
} as const;

export interface PresignUploadOptions {
  /** Original filename. Stored in metadata for display. */
  filename: string;
  /** Client-reported MIME. */
  contentType: string;
  /** Maximum bytes the client may upload. Enforced via signed-policy headers. */
  maxBytes: number;
  /** Owner (user id or anonymous session id). */
  ownerId: string;
  /** Seconds until the URL expires. Short — minutes, not hours. */
  expiresInSeconds?: number;
}

export interface PresignedUpload {
  url: string;
  key: string;
  method: 'PUT';
  headers: Record<string, string>;
  expiresAt: string;
}

/**
 * Generate a presigned PUT URL for direct browser upload.
 * Object key is server-generated; client never picks the key.
 */
export async function presignUpload(opts: PresignUploadOptions): Promise<PresignedUpload> {
  const e = env();
  const id = randomUUID();
  const key = `${PREFIX.inputs}/${opts.ownerId}/${id}/${sanitizeName(opts.filename)}`;
  const expires = opts.expiresInSeconds ?? 600;

  const cmd = new PutObjectCommand({
    Bucket: e.S3_BUCKET,
    Key: key,
    ContentType: opts.contentType,
    ContentLength: opts.maxBytes, // upper bound; client must send <= this
    Metadata: {
      'original-name': encodeURIComponent(opts.filename),
      'owner-id': opts.ownerId,
    },
  });

  const url = await getSignedUrl(s3(), cmd, { expiresIn: expires });
  return {
    url,
    key,
    method: 'PUT',
    headers: { 'Content-Type': opts.contentType },
    expiresAt: new Date(Date.now() + expires * 1000).toISOString(),
  };
}

export interface PresignDownloadOptions {
  key: string;
  filename: string;
  contentType: string;
  expiresInSeconds?: number;
}

export async function presignDownload(opts: PresignDownloadOptions): Promise<{
  url: string;
  expiresAt: string;
}> {
  const e = env();
  const expires = opts.expiresInSeconds ?? 600;
  const cmd = new GetObjectCommand({
    Bucket: e.S3_BUCKET,
    Key: opts.key,
    ResponseContentType: opts.contentType,
    ResponseContentDisposition: `attachment; filename="${sanitizeName(opts.filename)}"`,
  });
  const url = await getSignedUrl(s3(), cmd, { expiresIn: expires });
  return { url, expiresAt: new Date(Date.now() + expires * 1000).toISOString() };
}

export async function headObject(key: string): Promise<{ size: number; contentType: string } | null> {
  const e = env();
  try {
    const r = await s3().send(new HeadObjectCommand({ Bucket: e.S3_BUCKET, Key: key }));
    return { size: r.ContentLength ?? 0, contentType: r.ContentType ?? 'application/octet-stream' };
  } catch (err: unknown) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

export async function downloadToBuffer(key: string): Promise<Buffer> {
  const e = env();
  const r = await s3().send(new GetObjectCommand({ Bucket: e.S3_BUCKET, Key: key }));
  if (!r.Body) throw new Error(`empty body for ${key}`);
  return await streamToBuffer(r.Body as Readable);
}

export async function uploadBuffer(args: {
  key: string;
  body: Buffer;
  contentType: string;
  metadata?: Record<string, string>;
}): Promise<void> {
  const e = env();
  await s3().send(
    new PutObjectCommand({
      Bucket: e.S3_BUCKET,
      Key: args.key,
      Body: args.body,
      ContentType: args.contentType,
      Metadata: args.metadata,
    }),
  );
}

export async function deleteKey(key: string): Promise<void> {
  const e = env();
  await s3().send(new DeleteObjectCommand({ Bucket: e.S3_BUCKET, Key: key }));
}

/**
 * List objects under a prefix and return those older than `olderThanSeconds`.
 * Used by the cleanup sweeper as a backstop to bucket lifecycle rules.
 */
export async function listExpired(prefix: string, olderThanSeconds: number): Promise<string[]> {
  const e = env();
  const cutoff = Date.now() - olderThanSeconds * 1000;
  const expired: string[] = [];
  let token: string | undefined;
  do {
    const r = await s3().send(
      new ListObjectsV2Command({ Bucket: e.S3_BUCKET, Prefix: prefix, ContinuationToken: token }),
    );
    for (const obj of r.Contents ?? []) {
      if (obj.Key && obj.LastModified && obj.LastModified.getTime() < cutoff) {
        expired.push(obj.Key);
      }
    }
    token = r.NextContinuationToken;
  } while (token);
  return expired;
}

export function buildOutputKey(jobId: string, filename: string): string {
  return `${PREFIX.outputs}/${jobId}/${sanitizeName(filename)}`;
}

function sanitizeName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._\- ()]/g, '_').slice(0, 200);
}

function isNotFound(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    ('name' in err && (err as { name: string }).name === 'NotFound') ||
    (typeof err === 'object' &&
      err !== null &&
      '$metadata' in err &&
      (err as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode === 404)
  );
}

async function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of stream) {
    chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
  }
  return Buffer.concat(chunks);
}
