import type {
  CrmFieldKind,
  CrmHandle,
  CrmImportCountry,
  CrmImportSettings,
  CrmImportTarget,
} from '../contracts';
import type { CrmImportInvalidReason, CrmImportPhoneFailure } from './import-rows.schemas';

/** A custom field as the import reads it (CrmField has these and more). */
export interface CrmFieldLike {
  id: string;
  name: string;
  kind: CrmFieldKind;
  choices: readonly string[];
}

export type CrmLocalPhone =
  | { ok: true; e164: string }
  | { ok: false; reason: CrmImportPhoneFailure };

/** One person to create or update; `values` maps a field id to its canonical text. */
export interface CrmImportDraft {
  row_no: number;
  phone: string | null;
  name: string | null;
  handles: CrmHandle[];
  tag_names: string[];
  values: Record<string, string>;
  note: string | null;
}

export interface CrmImportInvalidRow {
  row_no: number;
  reason: CrmImportInvalidReason;
}

/** `rows` counts every data row; `repeated` lists the rows folded into an earlier draft. */
export interface CrmImportPlan {
  rows: number;
  drafts: CrmImportDraft[];
  invalid: CrmImportInvalidRow[];
  repeated: number[];
}

export interface CrmPlanImportInput {
  header: readonly string[];
  rows: readonly (readonly string[])[];
  settings: CrmImportSettings;
  fields: readonly CrmFieldLike[];
}

export interface CrmRowContext {
  mapping: readonly CrmImportTarget[];
  country: CrmImportCountry;
  fields: ReadonlyMap<string, CrmFieldLike>;
}

export type CrmReadRow =
  | { kind: 'draft'; draft: CrmImportDraft }
  | { kind: 'invalid'; row: CrmImportInvalidRow };
