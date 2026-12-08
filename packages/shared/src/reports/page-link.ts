/**
 * One teacher file as the report PDF links it: the report page with `?file=`, so the family opens
 * it after the page's WhatsApp code. A signed storage URL would expire and skip that check.
 */
export function reportFileUrl(input: { origin: string; publicId: string; fileId: string }): string {
  const query = new URLSearchParams({ file: input.fileId });
  return `${input.origin}/report/${input.publicId}?${query.toString()}`;
}
