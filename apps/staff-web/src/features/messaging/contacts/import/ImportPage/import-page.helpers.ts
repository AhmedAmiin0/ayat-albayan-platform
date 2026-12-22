import {
  crmImportOwnerSchema,
  crmImportTargetSchema,
  type CrmImportOwner,
  type CrmImportSettings,
  type CrmImportTarget,
} from '@ab/shared';
import { z } from 'zod';
import type { ImportChoices } from './ImportPage.types';

const FIELD = 'field:';
const dataUrl = z.string();

/** A target as its select option's value: the kind, or `field:<id>`. */
export const targetValue = (target: CrmImportTarget): string =>
  target.kind === 'field' ? `${FIELD}${target.field_id}` : target.kind;

export const targetOf = (value: string): CrmImportTarget =>
  crmImportTargetSchema.parse(
    value.startsWith(FIELD)
      ? { kind: 'field', field_id: value.slice(FIELD.length) }
      : { kind: value },
  );

const ownerOf = (value: string): CrmImportOwner =>
  crmImportOwnerSchema.parse(
    value === 'none' || value === 'auto' ? { kind: value } : { kind: 'profile', profile_id: value },
  );

/** The PUT body: the preview reads the same settings the run will. */
export const settingsOf = (c: ImportChoices, tagId: string | null): CrmImportSettings => ({
  mapping: c.mapping,
  rule: c.rule,
  country: c.country,
  tag_id: tagId,
  tag_name: null,
  owner: ownerOf(c.owner),
});

/** The file as base64, which the upload route carries. */
export function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(dataUrl.parse(reader.result).replace(/^data:[^,]*,/, ''));
    reader.onerror = () => reject(reader.error ?? new Error('read_failed'));
    reader.readAsDataURL(file);
  });
}

/** The live (unarchived) items of a tags or fields read, or none yet. */
export const liveItems = <T extends { archived: boolean }>(read: { items: T[] } | undefined) =>
  (read?.items ?? []).filter((item) => !item.archived);

/** The import while `step` is the one shown, else null: each step renders only on its own. */
export const shownAt = <T>(imp: T | undefined, now: string, step: string): T | null =>
  now === step ? (imp ?? null) : null;
