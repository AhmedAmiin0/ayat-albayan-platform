/**
 * A picked or recorded file's bytes, by fetch: the installed builds have no file-system module.
 * Expo answers 404 for a copy that is gone, with a text that must never be uploaded as the file.
 */
export async function readLocalFile(uri: string): Promise<ArrayBuffer> {
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`local file not readable (${String(res.status)})`);
  return res.arrayBuffer();
}
