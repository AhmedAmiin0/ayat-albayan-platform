import type { Bucket } from '@/common/storage/storage.paths';

// The object-storage port (docs/45): one interface, two adapters (objects.supabase.ts: today's
// Supabase Storage; s3-store.ts: MinIO through the S3 API). Keys are bare object keys: the
// «minio:» marker of a stored path is the router's business (StorageService), never an adapter's.

export interface ObjectKey {
  bucket: Bucket;
  key: string;
}

export interface PutObject extends ObjectKey {
  body: Uint8Array;
  contentType: string;
  /** Only when no object holds the key (If-None-Match: *); a present one throws ObjectExists. */
  ifAbsent?: boolean;
  /** Ends the request, so it cannot land late over a newer object. S3 only: Supabase has no cut. */
  signal?: AbortSignal | undefined;
}

/** A put with ifAbsent found the key already taken (S3 412): the object there was kept. */
export class ObjectExists extends Error {
  constructor() {
    super('storage object exists');
  }
}

/** What the client declared for an upload slot (the route's zod schema checked it). */
export interface SlotFile {
  size: number;
  mime: string;
}

/** A slot's key and the exact file it admits (MinIO signs both; Supabase's bucket checks them). */
export interface SlotKey extends ObjectKey {
  file: SlotFile;
}

export interface ObjectInfo {
  size: number;
  contentType: string;
}

export interface SignedGet extends ObjectKey {
  seconds: number;
  /** Save-as name (Content-Disposition attachment; filename*=UTF-8''…). */
  download?: string;
  /**
   * No browser and no cache may keep the answer. A Supabase link cannot say it: there the upload
   * did (client-core slotUploader).
   */
  noStore?: boolean;
}

export interface SignedPut {
  /** Supabase's upload token (uploadToSignedUrl); empty for a plain PUT URL. */
  token: string;
  signedUrl: string;
}

/** A bounded read of one folder; `after` is the cursor the previous page returned. */
export interface ListPage {
  bucket: Bucket;
  /** A folder path ending in «/». */
  prefix: string;
  limit: number;
  after: string | null;
}

export interface ListedObject {
  key: string;
  /** ISO instant of its last write. */
  modifiedAt: string;
}

/** `next` is null on the last page. */
export interface ObjectPage {
  objects: ListedObject[];
  next: string | null;
}

export interface ObjectStore {
  /** Writes (overwrites) an object; throws when the store refused it. */
  put(o: PutObject): Promise<void>;
  /** The whole object, null when missing. */
  get(o: ObjectKey): Promise<Uint8Array | null>;
  /** Its first `bytes` bytes, null when missing. */
  head(o: ObjectKey, bytes: number): Promise<Uint8Array | null>;
  info(o: ObjectKey): Promise<ObjectInfo | null>;
  /** Present and within the bucket's limits (a client upload is checked through this). */
  exists(o: ObjectKey): Promise<boolean>;
  /** Removes these keys of one bucket; a missing key is a no-op. */
  remove(input: { bucket: Bucket; keys: readonly string[] }): Promise<void>;
  /** Every key under a prefix (recursive). */
  list(input: { bucket: Bucket; prefix: string }): Promise<string[]>;
  /** One page of the objects directly under a folder (its sub-folders are left out). */
  listPage(input: ListPage): Promise<ObjectPage>;
  /** Server-side copy inside this store. */
  copy(input: { from: ObjectKey; to: ObjectKey }): Promise<void>;
  signedGet(o: SignedGet): Promise<string>;
  /** key → url; a key the store cannot sign is left out. */
  signedGets(input: {
    bucket: Bucket;
    keys: readonly string[];
    seconds: number;
  }): Promise<Map<string, string>>;
  signedPut(o: SlotKey): Promise<SignedPut>;
}
