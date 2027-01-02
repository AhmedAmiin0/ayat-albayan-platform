/** The keys of the messages a finished package causes, each followed by the id of that package. */
export const RENEWAL_KEYS = {
  link: 'renewal_link:',
  finished: 'package_finished:',
  reply: 'renewal_reply:',
} as const;

const PREFIXES = Object.values(RENEWAL_KEYS);

/** A message the package renewal wrote by itself: one of its keys, and no person as its author. */
export function isRenewalMessage(row: {
  dedup_key: string | null;
  created_by: string | null;
}): boolean {
  const key = row.dedup_key ?? '';
  return row.created_by === null && PREFIXES.some((prefix) => key.startsWith(prefix));
}
