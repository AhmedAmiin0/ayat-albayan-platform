const LETTER = /\p{L}/gu;
/** «@» marks a chat handle; a phone number or an emoji fails the letter count instead. */
const HANDLE = /@/u;

const isReadable = (name: string): boolean =>
  !HANDLE.test(name) && (name.match(LETTER)?.length ?? 0) >= 2;

/**
 * The trimmed name when people can read it as one, else null, so the caller shows its fallback.
 * Chat profile names reach the platform as typed by their owner (docs/65 DATA-9).
 */
export function readableName(raw: string | null | undefined): string | null {
  const name = raw?.trim() ?? '';
  return isReadable(name) ? name : null;
}
