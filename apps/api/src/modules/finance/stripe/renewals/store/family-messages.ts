import { normalizeArabic } from '@ab/core';
import { firstName } from '@ab/schedule';
import { lenientLabel, parseOrNull, sendUnconfirmed } from '@ab/shared';
import { z } from 'zod';
import { isRenewalMessage, receiptMime } from '@/modules/messaging/whatsapp';
import type { RenewalFacts } from '@/modules/finance/stripe/renewals/renewals.types';
import type { FamilyChild, FamilyMessage, WrittenTo } from './store.types';

// What the messages of a family say about a finished package. Every list is oldest first.

const RENEWAL_TEMPLATES = ['academy_package_renewal_link_v1', 'package_finished'] as const;
/** The old script's messages keep no key: their text opens with the template's name. */
const RELAYED = RENEWAL_TEMPLATES.map((key) => `[${key}]`);
const OFFICE_KEYS = ['admin:', 'sales:'] as const;
const TEACHER_KEY = 'teacher:';

const time = (m: FamilyMessage): number => Date.parse(m.created_at);
const isOutbound = (m: FamilyMessage): boolean => m.direction === 'outbound';

const isTeachers = (m: FamilyMessage): boolean =>
  m.sent_by_teacher_id !== null || (m.dedup_key ?? '').startsWith(TEACHER_KEY);

/** It reached the family, is on its way, or may have reached it. */
const wentOut = (m: FamilyMessage): boolean =>
  m.status !== 'failed' || sendUnconfirmed(m.status, m.error_code);

/**
 * Whether a message of the family answers a lesson or its teacher (homework), not the office. What
 * never reached the family is no message it could answer.
 */
export function isAboutLesson(m: FamilyMessage, rows: readonly FamilyMessage[]): boolean {
  const sent = rows.filter((o) => isOutbound(o) && o.phone_e164 === m.phone_e164 && wentOut(o));
  const before = sent.findLast((o) => time(o) < time(m));
  return m.lesson_id !== null || (before !== undefined && isTeachers(before));
}

/** A photo or a PDF: what a receipt comes as. */
export const isReceiptFile = (m: FamilyMessage): boolean => receiptMime(m) !== null;

/** The family's files that may be a receipt, sent in this window. */
export const receiptsIn = (
  rows: readonly FamilyMessage[],
  { from, until }: { from: string; until: string },
): FamilyMessage[] =>
  rows
    .filter((m) => time(m) >= Date.parse(from) && time(m) <= Date.parse(until))
    .filter((m) => !isOutbound(m) && isReceiptFile(m) && !isAboutLesson(m, rows));

const spelled = (name: string): string => normalizeArabic(name);

/** Whole names first: two children may share a first name. */
const childCalled = (name: string, children: readonly FamilyChild[]): FamilyChild | undefined =>
  children.find((c) => spelled(c.name) === spelled(name)) ??
  children.find((c) => spelled(firstName(c.name)) === spelled(firstName(name)));

const paramsSchema = z.looseObject({ '1': lenientLabel });

/** The name a renewal message was filled with: its first value, else some line of its text. */
function namesIn(m: FamilyMessage): string[] {
  const first = parseOrNull(paramsSchema, m.template_params)?.['1'];
  return first ? [first] : (m.body ?? '').split('\n').filter((line) => line.trim() !== '');
}

const isRenewal = (m: FamilyMessage): boolean =>
  RENEWAL_TEMPLATES.some((key) => key === m.template_key) ||
  RELAYED.some((opening) => (m.body ?? '').startsWith(opening));

/** Whom the renewal messages since the last lesson name; a sibling's are not about this child. */
export function writtenTo(rows: readonly FamilyMessage[], to: WrittenTo): RenewalFacts['written'] {
  const named = rows
    .filter((m) => isOutbound(m) && time(m) >= Date.parse(to.since) && isRenewal(m) && wentOut(m))
    .filter((m) => m.dedup_key !== to.ownKey)
    .map((m) => namesIn(m).flatMap((name) => childCalled(name, to.children) ?? []));
  if (named.some((children) => children.some((c) => c.id === to.studentId))) return 'this_child';
  return named.some((children) => children.length === 0) ? 'unclear' : null;
}

/** Typed in the WhatsApp app: it comes back with no key, no author and no template. */
const isTyped = (m: FamilyMessage): boolean =>
  m.dedup_key === null && m.created_by === null && m.template_key === null;

export const staffWroteSince = (rows: readonly FamilyMessage[], since: string): boolean =>
  rows
    .filter((m) => isOutbound(m) && time(m) > Date.parse(since) && !isTeachers(m))
    .some((m) => isTyped(m) || OFFICE_KEYS.some((key) => (m.dedup_key ?? '').startsWith(key)));

/** A person sent the address of this link, so the family has it whatever became of our message. */
export const isLinkPassedOn = (rows: readonly FamilyMessage[], token: string): boolean =>
  rows
    .filter((m) => isOutbound(m) && wentOut(m) && !isRenewalMessage(m))
    .some((m) => (m.body ?? '').includes(`/pay/${token}`));
