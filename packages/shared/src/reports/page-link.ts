/**
 * One teacher file as the report PDF links it: the report page with `?file=`, so the family opens
 * it after the page's WhatsApp code. A signed storage URL would expire and skip that check.
 */
export function reportFileUrl(input: { origin: string; publicId: string; fileId: string }): string {
  return `${input.origin}/report/${input.publicId}?file=${encodeURIComponent(input.fileId)}`;
}
