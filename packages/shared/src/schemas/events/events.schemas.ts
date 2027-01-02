import { appSideSchema, conversationStatusSchema, leadStatusSchema } from '@ab/catalog';
import { instant } from '@ab/core';
import { z } from 'zod';

// guid, not uuid: a repeatable event takes its id from `md5(…)::uuid`, which sets no uuid version.
const envelope = z.object({ id: z.guid(), occurred_at: instant });

const eventOf = <K extends string, P extends z.ZodObject>(kind: K, payload: P) =>
  envelope.extend({ kind: z.literal(kind), payload });

// Payloads carry ids only, never personal data: a listener reads the rest itself (docs/57 §4.4).
const probe = z.strictObject({ probe_id: z.uuid() });
const request = z.strictObject({ request_id: z.uuid(), lesson_id: z.uuid() });
const answered = request.extend({ accepted: z.boolean() });
const lessonRoom = z.strictObject({ lesson_id: z.uuid() });
const resource = z.strictObject({ resource_id: z.uuid(), lesson_id: z.uuid() });
const wordMarks = z.strictObject({ lesson_id: z.uuid(), student_id: z.uuid(), batch_id: z.uuid() });
const pageMarks = wordMarks;
const book = z.strictObject({ book_id: z.uuid() });
/** A student invited to a teacher's meeting (docs/72 Part 7 item 8): the chat card follows. */
const invited = z.strictObject({ invitee_id: z.uuid(), meeting_id: z.uuid() });
/** A meeting ended, was cancelled or revoked, or moved: a listener reads what it is now. */
const meetingChanged = z.strictObject({ meeting_id: z.uuid() });
/** A ring to join started, was answered, declined, missed or cancelled (docs/79 §5). */
const lessonRing = z.strictObject({ ring_id: z.uuid(), lesson_id: z.uuid() });
const priceListPublished = z.strictObject({ price_list_id: z.uuid() });
/** The crm inbox (docs/77-crm-inbox-plan): `assignee_id` null = handed back to the unassigned. */
const chat = { conversation_id: z.uuid() };
const assigned = z.strictObject({ ...chat, assignee_id: z.uuid().nullable(), by_id: z.uuid() });
const statusChanged = z.strictObject({ ...chat, status: conversationStatusSchema });
const noteAdded = z.strictObject({ ...chat, note_id: z.uuid() });
/** The crm contacts (docs/77-crm-contacts-plan): tag_added only for a tag really added. */
const contact = { contact_id: z.uuid() };
const contactUpdated = z.strictObject({ ...contact, by_id: z.uuid().optional() });
const tagAdded = z.strictObject({ ...contact, tag_id: z.uuid() });
const tagRemoved = tagAdded.extend({ by_id: z.uuid() });
const merged = z.strictObject({ ...contact, merged_id: z.uuid(), by_id: z.uuid().nullable() });
const importFinished = z.strictObject({ import_id: z.uuid() });
/** The crm pipeline (docs/77-crm-pipeline-plan): `from` null = the lead was just created. */
const leadStatusChanged = z.strictObject({
  lead_id: z.uuid(),
  from: leadStatusSchema.nullable(),
  to: leadStatusSchema,
});
/** A deal entered a stage (from null: created) or left the board (to null: archived). */
const dealStageChanged = z.strictObject({
  deal_id: z.uuid(),
  from: z.uuid().nullable(),
  to: z.uuid().nullable(),
});
/** An admin raised an app's lowest build: its phones get a push to update (0 = off, never sent). */
const minBuildRaised = z.strictObject({ side: appSideSchema, min_build: z.int().positive() });
/** Heavy work without tries left (finish_work); `subject` is the id of what it was about. */
const workFailed = z.strictObject({
  item_id: z.int().positive(),
  kind: z.string().min(1),
  subject: z.string().min(1),
});
/** Who teaches the girls was changed (R-OPEN): a listener reads the present value itself. */
const genderRuleChanged = z.strictObject({ by_id: z.uuid() });

/** One schema per kind. `events.probe` only proves the transport end to end. */
const CATALOGUE = [
  eventOf('events.probe', probe),
  eventOf('reschedule_request.created', request),
  eventOf('reschedule_request.answered', answered),
  eventOf('lesson_room.started', lessonRoom),
  eventOf('lesson_room.ended', lessonRoom),
  eventOf('lesson_room.reopened', lessonRoom),
  eventOf('lesson_resource.added', resource),
  eventOf('lesson.word_marks.saved', wordMarks),
  eventOf('lesson.page_marks.saved', pageMarks),
  eventOf('lesson_book.updated', book),
  eventOf('meeting_invite.created', invited),
  eventOf('meeting.changed', meetingChanged),
  eventOf('lesson_ring.updated', lessonRing),
  eventOf('pricing.price_list_published', priceListPublished),
  eventOf('conversation.assigned', assigned),
  eventOf('conversation.status_changed', statusChanged),
  eventOf('conversation.note_added', noteAdded),
  eventOf('contact.updated', contactUpdated),
  eventOf('contact.tag_added', tagAdded),
  eventOf('contact.tag_removed', tagRemoved),
  eventOf('contact.merged', merged),
  eventOf('contact.import_finished', importFinished),
  eventOf('app.min_build_raised', minBuildRaised),
  eventOf('work_item.failed', workFailed),
  eventOf('gender_rule.changed', genderRuleChanged),
  eventOf('lead.status_changed', leadStatusChanged),
  eventOf('deal.stage_changed', dealStageChanged),
] as const;

export const domainEvent = z.discriminatedUnion('kind', CATALOGUE);
export type DomainEvent = z.infer<typeof domainEvent>;
export type EventKind = DomainEvent['kind'];
export type EventOf<K extends EventKind> = Extract<DomainEvent, { kind: K }>;

export const EVENT_KINDS: readonly EventKind[] = CATALOGUE.map((s) => s.shape.kind.value);

/** The outbox's last_error column holds at most 500 characters. */
const REASON_MAX = 500;

/** An outbox row (or any raw value) as a typed event, or why it is not one. */
export function parseDomainEvent(
  raw: unknown,
): { ok: true; event: DomainEvent } | { ok: false; reason: string } {
  const parsed = domainEvent.safeParse(raw);
  return parsed.success
    ? { ok: true, event: parsed.data }
    : { ok: false, reason: z.prettifyError(parsed.error).slice(0, REASON_MAX) };
}
