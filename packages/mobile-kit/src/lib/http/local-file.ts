/**
 * The bytes of a file on the phone (a picker's cached copy, file://), read through fetch because
 * the installed builds have no file-system module. A missing file does not reject the fetch: Expo
 * answers with a 404, on Android with a «File not found» text that must never be uploaded.
 */
export async function readLocalFile(uri: string): Promise<ArrayBuffer> {
  const res = await fetch(uri);
  if (!res.ok) throw new Error(`local file not readable (${String(res.status)})`);
  return res.arrayBuffer();
}
