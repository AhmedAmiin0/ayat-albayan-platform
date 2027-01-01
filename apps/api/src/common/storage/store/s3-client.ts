import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import type { MinioEnv } from '@/config/env/env.storage';
import { SLOT_SIGNED_HEADERS } from './s3-slot';
import { S3Store, type S3Command } from './s3-store';

/**
 * A download is signed at the start of a window a quarter of its lifetime long, not now: every
 * read in the window gets the same URL, so clients keep the file they hold, and it still lives
 * three quarters of its lifetime, longer than any client caches it. SigV4 caps the lifetime at
 * 7 days, so the window moves the start, never the expiry.
 */
export function signingWindowStart(now: Date, seconds: number): Date {
  const windowMs = Math.max(1, Math.floor(seconds / 4)) * 1000;
  return new Date(Math.floor(now.getTime() / windowMs) * windowMs);
}

const downloadDate = (seconds: number) => ({
  signingDate: signingWindowStart(new Date(), seconds),
});

/** One S3 client per host: path-style (MinIO), checksums only where S3 requires them. */
export function s3Client(m: MinioEnv, endpoint: string): S3Client {
  return new S3Client({
    endpoint,
    region: m.region,
    forcePathStyle: true,
    credentials: { accessKeyId: m.accessKey, secretAccessKey: m.secretKey },
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    maxAttempts: 2,
    // A stalled MinIO fails the call (error surfaced) instead of holding a request open.
    requestHandler: { connectionTimeout: 3_000, requestTimeout: 60_000 },
  });
}

/**
 * MinIO's adapter: requests go to the internal endpoint (http://ayat-minio:9000); URLs are signed
 * for the public host (https://files.ayatalbayan.com), which Caddy proxies with its Host header
 * kept, so the signature MinIO checks is the one the client was given (docs/45).
 */
export function minioStore(m: MinioEnv): S3Store {
  const internal = s3Client(m, m.endpoint);
  const publicHost = s3Client(m, m.publicUrl);
  return new S3Store({
    send: (command: S3Command, abortSignal) =>
      internal.send(command as Parameters<S3Client['send']>[0], { abortSignal }),
    // A slot's size and type stay request headers MinIO checks (absent on a GET: nothing to sign).
    // An upload slot is one-off: signed now, it keeps its full 15 minutes.
    sign: (command, seconds) => {
      const at = command instanceof GetObjectCommand ? downloadDate(seconds) : {};
      const options = { expiresIn: seconds, signableHeaders: SLOT_SIGNED_HEADERS, ...at };
      return getSignedUrl(publicHost, command, options);
    },
    bucketOf: (bucket) => `${m.bucketPrefix}${bucket}`,
  });
}
