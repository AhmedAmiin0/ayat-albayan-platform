import {
  isIntegrationPlainKey,
  type IntegrationConfigItem,
  type IntegrationKey,
} from '@ab/catalog';
import { draftOf, type IntegrationDraft } from '@/features/platform/integrations/integrations-form';
import type { HeldIntegrationDrafts, PlainEdit } from './integration-drafts.types';

/** The map with `key` set to `value`, or without it (null). */
export function placeIntegrationDraft(
  all: HeldIntegrationDrafts,
  key: IntegrationKey,
  value: string | null,
): HeldIntegrationDrafts {
  if (value !== null) return { ...all, [key]: value };
  if (all[key] === undefined) return all;
  return Object.fromEntries(Object.entries(all).filter(([k]) => k !== key));
}

/** Each edited plain field is held only while it differs from the value in use. */
export function placePlainDrafts(
  all: HeldIntegrationDrafts,
  edit: PlainEdit,
): HeldIntegrationDrafts {
  return edit.items.reduce((held, item) => {
    if (!isIntegrationPlainKey(item.key) || edit.next[item.key] === undefined) return held;
    const typed = edit.next[item.key] ?? '';
    return placeIntegrationDraft(held, item.key, typed === (item.value ?? '') ? null : typed);
  }, all);
}

/** The form's fields: the held edit where there is one, else the value in use. */
export function heldDraftOf(
  items: readonly IntegrationConfigItem[],
  held: HeldIntegrationDrafts,
): IntegrationDraft {
  const out = draftOf(items);
  for (const i of items) {
    const typed = held[i.key];
    if (isIntegrationPlainKey(i.key) && typed !== undefined) out[i.key] = typed;
  }
  return out;
}
