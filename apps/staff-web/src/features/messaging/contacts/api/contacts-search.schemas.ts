import { id } from '@ab/core';
import { crmContactFilterShape as shape, crmContactViewSchema } from '@ab/shared';
import { z } from 'zod';

const loose = <T extends z.ZodType>(schema: T) => schema.optional().catch(undefined);

/**
 * The list's state in the URL (review 3.5): its filters, the saved view they came from and the
 * keyset cursors walked, so the contact page's way back and a reload show the same page. A value
 * that does not parse is dropped, never an error.
 */
const contactsSearchSchema = z.object({
  view: loose(crmContactViewSchema),
  q: loose(shape.q),
  tag: loose(shape.tag),
  channel: loose(shape.channel),
  stage: loose(shape.stage),
  owner: loose(shape.owner),
  field: loose(shape.field),
  value: loose(shape.value),
  saved: loose(id()),
  after: loose(z.array(z.string().min(1).max(512)).max(200)),
});
export type ContactsSearch = z.infer<typeof contactsSearchSchema>;

/** A contact's page keeps the list it was opened from, for its way back. */
const contactSearchSchema = z.object({ list: loose(contactsSearchSchema) });
type ContactSearch = z.infer<typeof contactSearchSchema>;

/** The import wizard keeps its import's id, so leaving and coming back shows the run. */
const importSearchSchema = z.object({ id: loose(id()) });
type ImportSearch = z.infer<typeof importSearchSchema>;

export const parseContactsSearch = (raw: Record<string, unknown>): ContactsSearch =>
  contactsSearchSchema.parse(raw);
export const parseContactSearch = (raw: Record<string, unknown>): ContactSearch =>
  contactSearchSchema.parse(raw);
export const parseImportSearch = (raw: Record<string, unknown>): ImportSearch =>
  importSearchSchema.parse(raw);
