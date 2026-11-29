import {
  customConfigUpsertSchema,
  customKeySchema,
  type CustomConfigUpsert,
  type CustomConfigView,
} from '@ab/settings';
import { jsonText } from '@ab/client-core';
import { t } from '@ab/web-kit';
import { z } from 'zod';

/** The add/edit form's boxes (the value is JSON text). */
export interface CustomDraft {
  key: string;
  value: string;
  description: string;
  isPublic: boolean;
}

export interface CustomDraftErrors {
  key?: string;
  value?: string;
}
export type CustomDraftResult =
  | { ok: true; key: string; body: CustomConfigUpsert }
  | { ok: false; errors: CustomDraftErrors };

export const emptyDraft = (): CustomDraft => ({
  key: '',
  value: '',
  description: '',
  isPublic: false,
});

export const draftOf = (e: CustomConfigView): CustomDraft => ({
  key: e.key,
  value: JSON.stringify(e.value, null, 2),
  description: e.description ?? '',
  isPublic: e.isPublic,
});

const c = t.config.custom;
const VALUE_MESSAGES: Record<string, string> = { null_value: c.nullValue, too_large: c.tooLarge };

const anyJson = jsonText(z.unknown());

const jsonValue = z.string().transform((text, ctx): unknown => {
  try {
    return anyJson.parse(text);
  } catch {
    ctx.addIssue({ code: 'custom', message: 'invalid_json' });
    return z.NEVER;
  }
});

type ValueResult = { body: CustomConfigUpsert; error?: never } | { body?: never; error: string };

const descriptionOf = (d: CustomDraft): string | null => d.description.trim() || null;

const valueMessage = (issues: readonly z.core.$ZodIssue[]): string =>
  VALUE_MESSAGES[issues[0]?.message ?? ''] ?? c.invalidJson;

function valueOf(d: CustomDraft): ValueResult {
  const value = jsonValue.safeParse(d.value);
  if (!value.success) return { error: c.invalidJson };
  const body = customConfigUpsertSchema.safeParse({
    value: value.data,
    description: descriptionOf(d),
    isPublic: d.isPublic,
  });
  if (body.success) return { body: body.data };
  return { error: valueMessage(body.error.issues) };
}

const keyError = (issues: readonly z.core.$ZodIssue[]): string =>
  issues.some((i) => i.message === 'reserved_key') ? c.reservedKey : c.invalidKey;

/** Validates with the API's own schemas, so the screen and the server never disagree. */
export function parseDraft(d: CustomDraft): CustomDraftResult {
  const key = customKeySchema.safeParse(d.key.trim());
  const value = valueOf(d);
  if (key.success && value.body) return { ok: true, key: key.data, body: value.body };
  const errors: CustomDraftErrors = {};
  if (key.error) errors.key = keyError(key.error.issues);
  if (value.error) errors.value = value.error;
  return { ok: false, errors };
}

/** Does the search box's text match the entry's key or description? */
export function matchesCustom(e: CustomConfigView, query: string): boolean {
  const needle = query.trim().toLowerCase();
  return needle === '' || `${e.key} ${e.description ?? ''}`.toLowerCase().includes(needle);
}
