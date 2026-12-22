import type { ButtonVariant } from '@ab/mobile-kit';

/** One button of a row; `spoken` names the row it acts on. */
export interface RowAction {
  key: string;
  label: string;
  spoken: string;
  variant: ButtonVariant;
  onPress: () => void;
}

export interface ActionRow {
  key: string;
  title: string;
  subtitle?: string | undefined;
  /** A long text under the title that wraps in full (a field's value), never cut. */
  detail?: string | undefined;
  /** The detail is the row's name (a tag's): drawn in the title's size, weight and ink. */
  detailStrong?: boolean | undefined;
  /** An LTR value beside the title (a number, a handle). */
  meta?: string | undefined;
  /** A tag drawn on its tone at the row's start. */
  chip?: { label: string; tone: number } | undefined;
  actions: readonly RowAction[];
}

export interface ActionRowsProps {
  rows: readonly ActionRow[];
  testID?: string;
}

/** The words of a tag's or a field's edit and archive / restore. */
export interface ManageWords {
  editOne: string;
  archive: string;
  restore: string;
  archiveOne: string;
  restoreOne: string;
}

export interface ManageAsk {
  name: string;
  archived: boolean;
  words: ManageWords;
  onEdit: () => void;
  onArchive: () => void;
}
