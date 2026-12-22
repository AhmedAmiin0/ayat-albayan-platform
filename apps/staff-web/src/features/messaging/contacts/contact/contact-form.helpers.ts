import type { CrmHandleChannel } from '@ab/shared';
import { t } from '@ab/web-kit';

const F = t.crm.contacts.web.form;

/** The texts a contact form shows for the route's and the API's own codes. */
export const FORM_MESSAGES = {
  phone_or_handle: F.phoneOrHandle,
  handle_taken: F.handleTaken,
  phone_taken: t.crm.contacts.common.errors.phone_taken,
  ...t.common.phoneErrors,
};

export interface HandleValues {
  instagram: string;
  messenger: string;
}

const CHANNELS: readonly CrmHandleChannel[] = ['instagram', 'messenger'];

/** The typed handles, blank ones left out; the schema strips «@» and lowers the case. */
export const handlesOf = (v: HandleValues) =>
  CHANNELS.map((channel) => ({ channel, handle: v[channel].trim() })).filter(
    (h) => h.handle !== '',
  );

const firstHandle =
  (handles: readonly { channel: CrmHandleChannel; handle: string }[]) =>
  (channel: CrmHandleChannel) =>
    handles.find((h) => h.channel === channel)?.handle ?? '';

/** The edit form's start: one handle per channel, as stored. */
export const handleValues = (handles: readonly { channel: CrmHandleChannel; handle: string }[]) => {
  const of = firstHandle(handles);
  return { instagram: of('instagram'), messenger: of('messenger') };
};

const same = (a: { channel: string; handle: string }, b: { channel: string; handle: string }) =>
  a.channel === b.channel && a.handle.replace(/^@+/, '').toLowerCase() === b.handle;

/**
 * What changed: the new handles to add, and the one handle each channel shows when its text was
 * changed or cleared. A channel's other handles are not in the form, so they always stay.
 */
export function handleChanges(
  stored: readonly { channel: CrmHandleChannel; handle: string }[],
  typed: HandleValues,
) {
  const next = handlesOf(typed);
  const shown = CHANNELS.flatMap((channel) => stored.find((h) => h.channel === channel) ?? []);
  return {
    add_handles: next.filter((n) => !stored.some((h) => same(n, h))),
    remove_handles: shown.filter((h) => !next.some((n) => same(n, h))),
  };
}

/** The text fields of the create and edit forms: a name, then one handle per channel. */
export const TEXT_FIELDS = {
  name: { label: F.name, maxLength: 200, messages: FORM_MESSAGES },
  instagram: { label: F.instagram, hint: F.handleHint, dir: 'ltr', maxLength: 100 },
  messenger: { label: F.messenger, hint: F.handleHint, dir: 'ltr', maxLength: 100 },
} as const;
