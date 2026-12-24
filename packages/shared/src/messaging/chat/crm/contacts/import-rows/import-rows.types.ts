import type {
  CrmFieldKind,
  CrmHandle,
  CrmImportCountry,
  CrmImportSettings,
  CrmImportTarget,
} from '../contracts';
import type {
  CrmImportFate,
  CrmImportInvalidReason,
  CrmImportPhoneFailure,
} from './import-rows.schemas';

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

/** What one row's cells say, before it becomes a draft or is held back. */
export interface CrmRowReading {
  phone: CrmLocalPhone | null;
  handles: CrmHandle[];
  values: Record<string, string>;
  badField: boolean;
  fieldCells: string[];
  name: string | null;
  tags: string[];
  note: string | null;
}

export type CrmReadRow =
  | { kind: 'draft'; draft: CrmImportDraft }
  | { kind: 'invalid'; row: CrmImportInvalidRow };

/** What the run does with one draft (draftFates). */
export interface CrmDraftFate {
  row_no: number;
  fate: CrmImportFate;
  contact_id: string | null;
  /** The row ends on a chat, so it can keep an owner. */
  takes_owner: boolean;
  /**
   * It takes a turn of the automatic distribution: under fill, not when the contact has an owner
   * or took a turn on an earlier row.
   */
  takes_turn: boolean;
}
