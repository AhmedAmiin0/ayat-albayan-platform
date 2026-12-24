/**
 * The bytes of a file on the phone (a picker's cached copy, file://), read through fetch because
 * the installed builds have no file-system module. A missing file does not reject the fetch: Expo
 * answers it with a 404 and a «File not found» text, which must never be uploaded as the file.
 */
export async function readLocalFile(uri: string): Promise<ArrayBuffer> {
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`local file not readable (${String(res.status)})`);
  return res.arrayBuffer();
}
