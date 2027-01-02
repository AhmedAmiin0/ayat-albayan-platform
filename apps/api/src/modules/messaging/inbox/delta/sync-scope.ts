import { createHash } from 'node:crypto';
import { isHiddenPayload } from '@ab/shared';
import type { ThreadMessageRow } from '@/modules/messaging/whatsapp';
import { READING } from './delta-views';
import type { DeltaCaller } from './thread-delta.service';

/** What one caller's sync covers, resolved per request (rule 9). */
export interface SyncScope {
  /** null = every chat (admin, sales); a teacher's scope phones otherwise. */
  phones: string[] | null;
  /** The academy's own numbers: never synced. */
  hide: string[];
  /** Changes whenever what the caller may see changes: the phone wipes and resyncs. */
  key: string;
}

type Kind = DeltaCaller['kind'];
type Row = Pick<ThreadMessageRow, 'template_key' | 'interactive_payload' | 'body'>;

/** A bubble of any chat: never a reaction / edit / revoke marker row (migrations 900, 992). */
const bubble = (row: Row): boolean => !isHiddenPayload(row.interactive_payload);

/**
 * May this caller hold the row, as on her pages? One she may not (the signed-link templates for
 * sales, a price or a payment address for a teacher) is a `gone` tombstone, never a bubble.
 */
export const visibleTo = (kind: Kind, row: Row): boolean =>
  bubble(row) && READING[kind].visible(row);

const phonesOf = (caller: DeltaCaller): string[] | null =>
  caller.kind === 'teacher' ? [...caller.scope.phones].sort() : null;

/**
 * r3: a teacher's rows carry thread refs, texts without phone numbers and no payment message
 * (docs/71 Part 2). A new prefix makes the phone wipe the rows it stored in an older form.
 */
const keyParts = (caller: DeltaCaller, mark: string | null) =>
  caller.kind === 'teacher'
    ? { prefix: 'teacher:r3', refs: { mark } }
    : { prefix: caller.kind, refs: {} };

/**
 * The scope from the caller and the own numbers; the key hashes both (no phone in the payload).
 * A teacher's also hashes the ref secret's mark: a rotation changes every ref, so the store wipes.
 */
export function syncScope(
  caller: DeltaCaller,
  own: ReadonlySet<string>,
  mark: string | null,
): SyncScope {
  const phones = phonesOf(caller);
  const hide = [...own].sort();
  const { prefix, refs } = keyParts(caller, mark);
  const digest = createHash('sha256')
    .update(JSON.stringify({ phones, hide, ...refs }))
    .digest('hex');
  return { phones, hide, key: `${prefix}:${digest.slice(0, 16)}` };
}
