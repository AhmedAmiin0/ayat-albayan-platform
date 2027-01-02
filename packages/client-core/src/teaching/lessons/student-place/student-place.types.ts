import type { PluralForm } from '@ab/core';
import type { PlaceAction, PlacedLesson, PlacePreview, PlaceScope } from '@ab/schedule';
import type { QueryKey } from '@tanstack/react-query';
import type { Call } from '../../../core/http';

/** The texts of ar.json `lessons.place` the two apps share. */
export interface PlaceWords {
  total: Readonly<Record<PluralForm, string>>;
  later: string;
  onRuleOnly: string;
  packageLeft: string;
  packageShort: string;
  packageNone: string;
  packageEarly: string;
  ownerStays: string;
  ownerOnRule: string;
  /** On a weekly rule that ended, and not on this lesson. */
  ruleOver: string;
  sharedLimits: string;
  filesSeen: string;
  told: string;
  notTold: string;
  removeNotTold: string;
  clashAt: string;
  clashRest: string;
  aloneAt: string;
  error: Readonly<Record<string, string>>;
}

export interface PlaceLine {
  text: string;
  warns: boolean;
}

/** What the form says under its choices. */
export interface PlaceLines {
  /** What «all the remaining ones» covers; null for this lesson alone. */
  cover: string | null;
  /** Why the student has no second choice, or cannot leave from this lesson at all. */
  owner: string | null;
  /** The added student's package; null when the place does not count or a student leaves. */
  money: PlaceLine | null;
  /** The first lesson is before the package's first day, so it will not count on it. */
  early: string | null;
  /** What neither family can do on a shared lesson, and the files the added one will see. */
  notes: readonly string[];
  told: string;
}

/** The choice of the form, as far as its lines and texts read it. */
export type PlacePicked = Pick<StudentPlaceView, 'scope' | 'lessons' | 'counted'>;

export interface PlaceChoice {
  action: PlaceAction;
  student: Pick<PlaceStudent, 'name' | 'on_lesson'>;
  place: PlacePicked;
  preview: PlacePreview;
}

export interface PlaceErrorTexts {
  words: PlaceWords;
  fallback: string;
  /** An instant in the viewer's clock. */
  when: (at: string) => string;
  /** The lesson on the screen, and which lessons were chosen. */
  lessonAt: string;
  scope: PlaceScope;
}

/** The student the form is about. */
export interface PlaceStudent {
  id: string;
  name: string;
  code: string | null;
  /** false: only on the weekly rule, so they leave all the remaining ones. */
  on_lesson?: boolean;
}

export interface StudentPlaceInput {
  call: Call;
  words: PlaceWords;
  /** The app's key of every lesson read: all of them refresh after a write. */
  lessonsKey: QueryKey;
  newId: () => string;
  /** A date (YYYY-MM-DD) as the app writes it. */
  day: (date: string) => string;
  lesson: PlacedLesson & { id: string; students: readonly PlaceStudent[] };
  action: PlaceAction;
  onDone: () => void;
}

export interface StudentPlaceView {
  student: PlaceStudent | null;
  pick: (student: PlaceStudent | null) => void;
  /** Who may leave: the students of the lesson, and those on its weekly rule alone. */
  leaving: readonly PlaceStudent[];
  scope: PlaceScope;
  setScope: (scope: PlaceScope) => void;
  /** The weekly rule still runs, so «all the remaining ones» means something. */
  canRepeat: boolean;
  counted: boolean;
  setCounted: (counted: boolean) => void;
  /** How many lessons the choice covers now. */
  lessons: number;
  /** Null until the lessons, the package and the message are read. */
  lines: PlaceLines | null;
  /** Why they could not be read; null while they are, or still load. */
  previewError: unknown;
  retryPreview: () => void;
  isReady: boolean;
  /** The choices hold still while it saves: the answer is about what was sent. */
  isSaving: boolean;
  error: unknown;
  save: () => void;
}
