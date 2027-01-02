import type { ReportFormEntry, ReportView } from '@ab/shared';
import type { StepLines } from './words';

/** What the row of students reads of the form's answer. */
export interface StepEntry {
  student: Pick<ReportFormEntry['student'], 'id' | 'name' | 'code'>;
  report: Pick<ReportFormEntry['report'], 'status'>;
}

/**
 * What a form is busy with. A first send: on its way, or failed (also with words no save brought to
 * the server). `refused` and `unsaved` offer no second send: the form alone has the words. A sent
 * report: its correction typed and not sent, on its way, failed, or refused for good.
 */
export type FormPhase =
  | 'sending'
  | 'failed'
  | 'failedUnsaved'
  | 'refused'
  | 'unsaved'
  | 'edited'
  | 'resending'
  | 'editFailed'
  | 'editRefused';

/**
 * Words still in the form: `unsent`, the server has them as a draft; `unsaved`, it does not;
 * `refused`, it does not and never takes them from this form.
 */
export type FormText = 'unsent' | 'unsaved' | 'refused';

/** What an entry knows of its own form (formPhase). */
export interface FormSends {
  /** The report was sent before: what is typed now corrects it. */
  sent: boolean;
  pending: boolean;
  failed: boolean;
  /** The form holds words the server does not have. */
  unsaved: boolean;
  /** Sending them again meets the same refusal. */
  refused?: boolean | undefined;
}

export type ReportStepState = 'sent' | 'missing' | 'sending' | 'failed' | 'edited';

/** One student of the lesson in the row over the form. */
export interface ReportStep {
  id: string;
  /** With the code after it when another student of the lesson has the same name. */
  name: string;
  /** The server has the report. */
  sent: boolean;
  state: ReportStepState;
  /** What of it would be forgotten; undefined while nothing is. */
  text?: FormText | undefined;
}

/** What the forms told the row since it was opened. */
export interface Told {
  /** Received before the form is read again. */
  justSent: ReadonlySet<string>;
  phases: ReadonlyMap<string, FormPhase>;
}

export interface StudentStepsInput {
  entries: readonly StepEntry[];
  /** The student whose row was pressed to come here. */
  asked?: string | undefined;
}

/** A report the server has just received. */
export type ReceivedReport = Pick<ReportView, 'student_id' | 'edit_until'>;

/** The line after a first send: whose report, and until when it can be corrected. */
export interface SentNotice {
  name: string;
  editUntil: string | null;
}

/** Who would be forgotten by leaving now. */
export interface Leaving {
  /** Without a sent report while another one is sent, or whose send failed. */
  missing: ReportStep[];
  /** With a correction the server does not have yet, also one on its way. */
  edited: ReportStep[];
  /** Whose words are in the open form alone. */
  lost: ReportStep[];
}

export interface StudentSteps {
  steps: ReportStep[];
  /** The student whose form is shown. */
  current: ReportStep | undefined;
  sentCount: number;
  /** The students without a sent report; one on its way is not missing. */
  missing: ReportStep[];
  notice: SentNotice | null;
  /** Counts the forms that opened by themselves: each one takes the focus and the page's top. */
  turn: number;
  leaving: Leaving;
  /** Leaving now would forget somebody. */
  asks: boolean;
  pick: (studentId: string) => void;
  /** This student's report was received; a saved correction changes nothing here. */
  sent: (report: ReceivedReport) => void;
  tell: (studentId: string, phase: FormPhase | null) => void;
  /** Opens the form the question on leaving was about. */
  stay: () => void;
}

/** What one student's form finds around it. */
export interface StudentFormPort extends Pick<StudentSteps, 'sent' | 'tell'> {
  /** Named on the send button and in the bar; null in a lesson with one student. */
  name: string | null;
}

/** What a screen draws of one lesson's forms. */
export interface LessonReports {
  steps: StudentSteps;
  /** Whose form is open, in a lesson with several students. */
  open: ReportStep | undefined;
  lines: StepLines | null;
  portOf: (entry: { student: { id: string } }) => StudentFormPort;
}
