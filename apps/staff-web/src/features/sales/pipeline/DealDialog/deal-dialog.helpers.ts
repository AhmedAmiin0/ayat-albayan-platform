import { apiErrorCode } from '@ab/client-core';
import { formatPhone } from '@ab/core';
import type { DealContact } from '@ab/shared';
import { ApiError, t } from '@ab/web-kit';
import type { DealFormValues } from './DealDialog.types';

const D = t.crm.pipeline.deals;
const E = t.crm.pipeline.errors;
const GONE = 404;

/** Every refusal of a save in words; anything else (offline, 5xx) is the failure sentence. */
export const DEAL_MESSAGES = {
  contact_gone: D.contactGone,
  source_changed: E.source_changed,
  contacts_required: E.contacts_required,
  stage_missing: E.stage_missing,
  contact_required: D.contactRequired,
  title_required: D.titleRequired,
  invalidValue: D.titleTooLong,
  noAnswer: D.failed,
  error: D.failed,
};

/** A 404 of a save means the contact went (a merge emptied it): named so the form words it. */
export function savedOrWorded(error: unknown): never {
  throw error instanceof ApiError && error.status === GONE
    ? new ApiError(GONE, { code: 'contact_gone' })
    : error;
}

const WORDED: Readonly<Partial<Record<string, string>>> = DEAL_MESSAGES;

/** A refused save in words for a toast, once its dialog is closed: its code, else the failure. */
export function dealSaveText(error: unknown): string {
  const gone = error instanceof ApiError && error.status === GONE;
  return gone ? D.contactGone : (WORDED[apiErrorCode(error) ?? ''] ?? D.failed);
}

const hasName = (c: DealContact): boolean => c.name !== null && c.name.trim() !== '';

/** A contact as a radio option: its name, else its number isolated left to right. */
export const contactOptions = (items: readonly DealContact[]) =>
  items.map((c) => ({
    value: c.id,
    label: hasName(c) ? (c.name ?? '') : `\u2066${formatPhone(c.phone ?? '')}\u2069`,
  }));

type Missing = readonly [keyof DealFormValues, string, (v: DealFormValues) => boolean];

const MISSING: readonly Missing[] = [
  ['contact_id', 'contact_required', (v) => v.contact_id === ''],
  ['title', 'title_required', (v) => v.title.trim() === ''],
];

/** No contact picked and a blank title are both named at once, before the body's own check. */
export const missingOf = (values: DealFormValues) =>
  MISSING.filter(([, , empty]) => empty(values)).map(([path, message]) => ({ path, message }));
