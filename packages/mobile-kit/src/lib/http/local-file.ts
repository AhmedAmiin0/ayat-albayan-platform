/**
 * A file on the phone (a picker's cached copy, file://), opened through fetch because the
 * installed builds have no file-system module. A missing file does not reject the fetch: Expo
 * answers it with a 404 and a «File not found» text, which must never be uploaded as the file.
 */
async function openLocalFile(uri: string): Promise<Response> {
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`local file not readable (${String(res.status)})`);
  return res;
}

/** The file's bytes; rejects when it is missing or cannot be read. */
export async function readLocalFile(uri: string): Promise<ArrayBuffer> {
  const res = await openLocalFile(uri);
  return res.arrayBuffer();
}

/** The file's size from a Blob (native memory), so one that is too large is never read into JS. */
export async function localFileSize(uri: string): Promise<number> {
  const res = await openLocalFile(uri);
  const blob = await res.blob();
  return blob.size;
}
