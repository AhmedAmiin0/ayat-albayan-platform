import type { ReportView } from '@ab/shared';
import type { DraftSave } from '../../../report-draft';
import type { ReportFormMode } from '../../form-mode';

/** A later read holds a newer version than the open form: with the same text, or another. */
export type NewerCopy = 'none' | 'same' | 'other';

export interface HeldFacts {
  newer: NewerCopy;
  /** The send was refused for good. */
  final: boolean;
  /** A first send got no answer: the server may have it or not. */
  tried: boolean;
  /** The text is no longer the one the server confirmed to this form. */
  changed: boolean;
  /** No save is going to bring the changed text to the server by itself. */
  unsent: boolean;
}

/** An open form, of either version, as the web and the phone hold it. */
export interface HeldForm {
  /** The form's own copy. */
  report: ReportView;
  /** The copy read last. */
  read: ReportView;
  submit: { isPending: boolean; error: unknown };
  mode: { mode: ReportFormMode; locked: boolean };
  /** What is typed is what the last read holds. */
  same: () => boolean;
  /** What is typed differs from the sent copy. */
  edited: boolean;
  /** The autosave of a draft; `failed` where the device keeps no copy of its own. */
  draft?: Pick<DraftSave, 'changed' | 'failed'> | undefined;
  /** The form still shows the typed words once its time to edit is over. */
  showsClosed?: boolean | undefined;
}

export interface HeldState {
  /** The form holds text the server does not have. */
  unsaved: boolean;
  /** The last read is newer than the form. */
  newer: boolean;
  /** A newer report stands on the server than the one typed over. */
  overtaken: boolean;
  /** The time to edit ended over words that were not sent. */
  late: boolean;
  /** Nothing would be lost by starting the form again from the last read. */
  settled: boolean;
}
