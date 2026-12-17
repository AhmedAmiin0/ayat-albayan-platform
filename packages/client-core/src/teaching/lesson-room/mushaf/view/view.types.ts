import type { MarkKind, WordKey } from '@ab/shared';
import type { MushafPage } from '@ab/shared/mushaf';
import type { MarkedWord, MushafLastMark, PointedBy } from '../model';
import type { MushafPen } from '../mushaf-pen';
import type { MushafFilesPort, MushafFontPort } from '../pages';
import type { MushafStore } from '../store';
import type { MarksStudent, SaveMarks } from '../word-marks';

/** What a word's spoken label is made of, in the viewer's language. */
export interface WordLabelWords {
  /** «{word}، الآية {ayah}». */
  word: string;
  kinds: Readonly<Record<MarkKind, string>>;
  shaded: string;
  pointer: Readonly<Record<PointedBy, string>>;
  /** Verse numbers as the UI writes them (Arabic-Indic digits in Arabic). */
  number: (value: number) => string;
}

/** The guardian's status line: its template, the kind names and a word's place off the page. */
export interface WatchWords {
  /** «… «{word}»: {kind}». */
  status: string;
  kinds: Readonly<Record<MarkKind, string>>;
  /** A word that is not on the page on screen, named by its surah and verse. */
  place: (word: WordKey) => string;
}

/** The parts of a room's shared page the stage reads. */
export interface StageRoom {
  mushaf: MushafStore;
  files: MushafFilesPort;
  font: MushafFontPort;
}

export interface MushafStageState {
  page: number;
  pen: MushafPen;
  text: MushafPage | undefined;
  /** The mushaf font is usable for drawing. */
  fontReady: boolean;
  /** The text is read and the font settled (loaded, or failed to a fallback). */
  ready: boolean;
  failed: boolean;
  retry: () => void;
}

/** The parts of a room's shared page the marks save reads. */
export interface SaveRoom {
  mushaf: MushafStore;
  onSaveMarks: SaveMarks | null;
  students: readonly MarksStudent[];
}

export type SaveStatus = 'idle' | 'pending' | 'success' | 'error';

export interface StudentChoice {
  value: string;
  label: string;
}

export interface MushafFollow {
  shown: boolean;
  browsing: boolean;
  toggle: () => void;
}

export interface MushafShareToggle {
  on: boolean;
  toggle: () => void;
}

export interface MushafWatch {
  shown: boolean;
  last: MushafLastMark | null;
}

export interface MarksSave {
  marks: MarkedWord[];
  /** The report the marks go to; null until a group lesson's teacher picks. */
  studentId: string | null;
  setStudent: (id: string) => void;
  choices: StudentChoice[];
  canSave: boolean;
  busy: boolean;
  /** No marks, or no student picked yet. */
  empty: boolean;
  status: SaveStatus;
  save: () => void;
}
