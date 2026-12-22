import {
  CRM_IMPORT_MAX_BYTES,
  crmImportOwnerSchema,
  crmImportTargetSchema,
  type CrmImport,
  type CrmImportOwner,
  crmImportStatusSchema,
  type CrmImportSettings,
  type CrmImportTarget,
} from '@ab/shared';
import { z } from 'zod';
import type { ImportChoices } from './ImportPage.types';
import type { ImportStep } from './import-step.schemas';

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

const typedOrNull = (text: string): string | null => (text.trim() === '' ? null : text.trim());

/**
 * The PUT body: the preview reads the same settings the run will. A typed tag goes as its name
 * and the run finds or makes it (review 2.15), so a retry never meets a tag made the first time.
 */
export function settingsOf(c: ImportChoices): CrmImportSettings {
  const tagName = typedOrNull(c.newTag);
  return {
    mapping: c.mapping,
    rule: c.rule,
    country: c.country,
    tag_id: tagName === null ? typedOrNull(c.tagId) : null,
    tag_name: tagName,
    owner: ownerOf(c.owner),
  };
}

const CSV = /\.csv$/i;

/** The checks the server makes first, made before the upload (review 3.4); null when fine. */
export function fileProblem(file: Pick<File, 'name' | 'size'>): string | null {
  if (!CSV.test(file.name)) return 'not_csv';
  if (file.size === 0) return 'empty_file';
  return file.size > CRM_IMPORT_MAX_BYTES ? 'file_too_large' : null;
}

type StepRule = (chosen: ImportStep) => ImportStep;
const own: StepRule = (chosen) => chosen;
const run: StepRule = () => 'run';

/** A run started, ended or failed always shows the run; before it the step the person is on. */
const STEP_AT = z
  .record(crmImportStatusSchema, z.custom<StepRule>())
  .readonly()
  .decode({ uploaded: own, previewed: own, running: run, finished: run, failed: run });

/** The step shown: the upload with no import, else as its status says (also after a reload). */
export function stepOf(ask: { imp: CrmImport | null; open: boolean; chosen: ImportStep }) {
  if (!ask.open) return 'upload';
  return ask.imp === null ? ask.chosen : STEP_AT[ask.imp.status](ask.chosen);
}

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
export const shownAt = <T>(imp: T | null, now: string, step: string): T | null =>
  now === step ? imp : null;

/** The import of the route's id, once read; none without an id (a read left in the cache). */
export const openImport = (id: string | null, read: CrmImport | undefined): CrmImport | null =>
  id === null ? null : (read ?? null);
