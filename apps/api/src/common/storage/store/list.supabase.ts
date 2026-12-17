import { z } from 'zod';
import type { Db } from '@/common/db/db.module';
import type { ListPage, ObjectPage } from './object-store';

// Supabase Storage lists one folder at a time (a folder is a row with no id); walk them all.

type BucketApi = ReturnType<Db['storage']['from']>;

const PAGE = 1000;

/** A Storage API failure: not a PostgrestError, so it stays a plain 500. */
export const fail = (what: string, error: { message: string }): Error =>
  new Error(`storage ${what} failed: ${error.message}`);

async function page(api: BucketApi, input: { folder: string; offset: number }) {
  const { data, error } = await api.list(input.folder, { limit: PAGE, offset: input.offset });
  if (error) throw fail('list', error);
  return data;
}

/** One folder, every page: its object keys and its sub-folders. */
async function folderOf(api: BucketApi, folder: string) {
  const at = (name: string) => (folder ? `${folder}/${name}` : name);
  const rows: { id: string | null; name: string }[] = [];
  for (let offset = 0, more = true; more; offset += PAGE) {
    const got = await page(api, { folder, offset });
    rows.push(...got);
    more = got.length === PAGE;
  }
  const keys = rows.filter((r) => r.id).map((r) => at(r.name));
  return { keys, folders: rows.filter((r) => !r.id).map((r) => at(r.name)) };
}

/** Every object key under `prefix` (a folder path, '' for the bucket root). */
export async function listAll(api: BucketApi, prefix: string): Promise<string[]> {
  const out: string[] = [];
  const folders = [prefix.replace(/\/+$/, '')];
  for (let folder = folders.pop(); folder !== undefined; folder = folders.pop()) {
    const got = await folderOf(api, folder);
    out.push(...got.keys);
    folders.push(...got.folders);
  }
  return out;
}

/** A folder row has no id; a row without updated_at was written once, at created_at. */
const rowSchema = z.object({
  id: z.string().nullable(),
  name: z.string(),
  created_at: z.string().nullable(),
  updated_at: z.string().nullable(),
});
type Row = z.infer<typeof rowSchema>;
const offsetSchema = z.coerce.number().int().min(0);

const listedIn = (folder: string) => (r: Row) => {
  const modifiedAt = r.updated_at ?? r.created_at;
  const listed = r.id !== null && modifiedAt !== null;
  return listed ? [{ key: `${folder}/${r.name}`, modifiedAt }] : [];
};

/** One folder page by offset (the cursor is the next offset), by name so pages stay stable. */
export async function listPageOf(api: BucketApi, input: ListPage): Promise<ObjectPage> {
  const folder = input.prefix.replace(/\/+$/, '');
  const offset = offsetSchema.parse(input.after ?? 0);
  const sortBy = { column: 'name', order: 'asc' };
  const { data, error } = await api.list(folder, { limit: input.limit, offset, sortBy });
  if (error) throw fail('list', error);
  const objects = z.array(rowSchema).parse(data).flatMap(listedIn(folder));
  const next = data.length === input.limit ? String(offset + input.limit) : null;
  return { objects, next };
}
