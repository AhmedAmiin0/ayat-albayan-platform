import { crmFieldSchema, type CrmField, type CrmFieldPatch } from '@ab/shared';
import { asResponse } from '@/common/http/returns';
import type {
  CrmFieldRecord,
  CrmFieldUpdate,
} from '@/modules/messaging/numbers/crm/contacts/store';

export const toField = (r: CrmFieldRecord): CrmField =>
  asResponse(crmFieldSchema, {
    id: r.id,
    name: r.name,
    kind: r.kind,
    choices: r.choices,
    archived: r.archived_at !== null,
    position: r.position,
  });

/** The kind is never in a patch: a field's kind never changes. */
export const fieldUpdateOf = (patch: CrmFieldPatch, now: string): CrmFieldUpdate => ({
  ...(patch.name === undefined ? {} : { name: patch.name }),
  ...(patch.choices === undefined ? {} : { choices: patch.choices }),
  ...(patch.position === undefined ? {} : { position: patch.position }),
  ...(patch.archived === undefined ? {} : { archived_at: patch.archived ? now : null }),
});

/**
 * A choice field's new list keeps every old choice (stored values name them), once each; any
 * other kind takes none. null when the list is fine.
 */
export function choicesRefusal(field: CrmFieldRecord, next: readonly string[] | undefined) {
  if (next === undefined) return null;
  const refusals: readonly (readonly [boolean, string])[] = [
    [field.kind !== 'choice', 'choices_kind'],
    [new Set(next).size !== next.length, 'choices_repeat'],
    [field.choices.some((c) => !next.includes(c)), 'choices_removed'],
  ];
  return refusals.find(([fails]) => fails)?.[1] ?? null;
}
