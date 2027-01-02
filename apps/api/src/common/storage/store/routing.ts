import { storageKeyOf, storageProviderOf, type StorageProvider } from '@ab/shared';
import type { SignedDownload } from '@ab/shared';
import { SIGNED_URL_SECONDS, type Bucket } from '@/common/storage/storage.paths';
import type { ObjectKey, ObjectStore, SlotFile } from './object-store';
import { signingWindowStart } from './s3-client';
import { StorageNotConfigured, type StoreSource } from './store-source';

// StorageService's helpers (docs/45), beside it for its 150-line cap.

/** A stored path: «minio:<key>» lives in MinIO, a path without a marker in Supabase (docs/45). */
export interface ObjectRef {
  bucket: Bucket;
  path: string;
}

/** What an outside S3 writer needs (the LiveKit egress, egress-request.ts RecordingEnv). */
export interface S3Target {
  endpoint: string;
  region: string;
  bucket: string;
  accessKey: string;
  secret: string;
}

export interface Upload extends ObjectRef {
  body: Uint8Array;
  contentType: string;
  signal?: AbortSignal | undefined;
}
export interface Download extends ObjectRef {
  seconds?: number;
  download?: string;
  /** Nobody may keep the answer (object-store.ts SignedGet). */
  noStore?: boolean;
}
export interface ManyPaths {
  bucket: Bucket;
  paths: readonly string[];
}
/** A client upload slot: where, and the file it admits (the route's zod schema checked both). */
export interface UploadSlot extends ObjectRef {
  file: SlotFile;
}

interface Located {
  store: ObjectStore;
  key: ObjectKey;
}

/** A copy across stores (an old Supabase file into MinIO): read it, write it with its type. */
export async function transfer(src: Located, dst: Located): Promise<void> {
  const [body, info] = await Promise.all([src.store.get(src.key), src.store.info(src.key)]);
  if (!body || !info) throw new Error('storage copy failed: source missing');
  await dst.store.put({ ...dst.key, body, contentType: info.contentType });
}

const SIGNED_AT: Record<StorageProvider, (now: Date, seconds: number) => Date> = {
  supabase: (now) => now,
  minio: signingWindowStart,
};

/** When a download link really ends; `now` is read before signing, so it is never too late. */
function linkExpiry(input: { path: string; now: Date; seconds: number }): string {
  const signedAt = SIGNED_AT[storageProviderOf(input.path)](input.now, input.seconds);
  return new Date(signedAt.getTime() + input.seconds * 1000).toISOString();
}

/** Tests and the copy script pass their own adapters; the app builds them from DB and config. */
export const STORE_SOURCE = Symbol('STORE_SOURCE');

/** Paths grouped by the store they live in (only the stores that have some). */
export const byProvider = (paths: readonly string[]): Map<StorageProvider, string[]> => {
  const out = new Map<StorageProvider, string[]>();
  for (const p of paths)
    out.set(storageProviderOf(p), [...(out.get(storageProviderOf(p)) ?? []), p]);
  return out;
};

/** Stored path → url, from the store's key → url; a key it could not sign is left out. */
const urlsByPath = (paths: readonly string[], urls: Map<string, string>): [string, string][] =>
  paths.flatMap((path) => {
    const url = urls.get(storageKeyOf(path));
    return url ? [[path, url] as [string, string]] : [];
  });

/** What a link asks of its store: nothing that the caller did not say. */
const linkOf = ({ seconds = SIGNED_URL_SECONDS.ui, download, noStore }: Download) => ({
  seconds,
  ...(download ? { download } : {}),
  ...(noStore ? { noStore } : {}),
});

/** One GET URL, and when it really ends. */
export async function signOne(stores: StoreSource, ref: Download): Promise<SignedDownload> {
  const { path, bucket } = ref;
  const link = linkOf(ref);
  const now = new Date();
  const store = stores.store(storageProviderOf(path));
  const url = await store.signedGet({ bucket, key: storageKeyOf(path), ...link });
  return { url, expires_at: linkExpiry({ path, now, seconds: link.seconds }) };
}

/** Many GET URLs of one bucket, one call per store; an unsignable path is left out. */
export async function signMany(
  stores: StoreSource,
  input: ManyPaths & { seconds: number },
): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (const [provider, paths] of byProvider(input.paths)) {
    const keys = paths.map((path) => storageKeyOf(path));
    const sign = { bucket: input.bucket, keys, seconds: input.seconds };
    const urls = await stores.store(provider).signedGets(sign);
    for (const [path, url] of urlsByPath(paths, urls)) out.set(path, url);
  }
  return out;
}

/** The bulk copy's twin of a removed Supabase object (docs/45 §6): best effort, never fails it. */
export async function dropCopies(
  holder: ObjectStore | null,
  o: { bucket: Bucket; keys: readonly string[] },
): Promise<void> {
  await holder?.remove(o).catch(() => undefined);
}

/**
 * For a file that must not be found again: the bulk copy may hold a second one, and a store that
 * fails is said. The copies go first, so that a failure among them leaves the file the path names.
 * A «minio:» path without a MinIO config throws, because its file is still there.
 */
export async function removeFromEvery(stores: StoreSource, ref: ObjectRef): Promise<void> {
  const named = stores.store(storageProviderOf(ref.path));
  const removed = { bucket: ref.bucket, keys: [storageKeyOf(ref.path)] };
  const copies = stores.every().filter((store) => store !== named);
  await Promise.all(copies.map((store) => store.remove(removed)));
  await named.remove(removed);
}

/** A «minio:» path while MinIO is not configured holds nothing: missing (null), never a 500. */
export function missingWhenUnconfigured(e: unknown): null {
  if (e instanceof StorageNotConfigured) return null;
  throw e;
}
