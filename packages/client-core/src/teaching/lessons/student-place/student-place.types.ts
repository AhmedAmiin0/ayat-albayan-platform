import type { PluralForm } from '@ab/core';
import type { PlaceAction, PlacedLesson, PlacePreview, PlaceScope } from '@ab/schedule';
import type { QueryKey } from '@tanstack/react-query';
import type { Call } from '../../../core/http';

/** The texts of ar.json `lessons.place` the two apps share. */
export interface PlaceWords {
  total: Readonly<Record<PluralForm, string>>;
  later: string;
  packageLeft: string;
  packageShort: string;
  packageNone: string;
  told: string;
  notTold: string;
  removeNotTold: string;
  clashAt: string;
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
  /** The added student's package; null when the place does not count or a student leaves. */
  money: PlaceLine | null;
  told: string;
}

export interface PlaceChoice {
  action: PlaceAction;
  place: Pick<StudentPlaceView, 'scope' | 'lessons' | 'counted'>;
  preview: PlacePreview;
}

export interface PlaceErrorTexts {
  words: PlaceWords;
  fallback: string;
  /** An instant in the viewer's clock. */
  when: (at: string) => string;
}

/** The student the form is about. */
export interface PlaceStudent {
  id: string;
  name: string;
  code: string | null;
}

export interface StudentPlaceInput {
  call: Call;
  words: PlaceWords;
  /** The app's key of every lesson read: all of them refresh after a write. */
  lessonsKey: QueryKey;
  newId: () => string;
  lesson: PlacedLesson & { id: string };
  action: PlaceAction;
  onDone: () => void;
}

export interface StudentPlaceView {
  student: PlaceStudent | null;
  pick: (student: PlaceStudent | null) => void;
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
  hasPreviewFailed: boolean;
  retryPreview: () => void;
  isReady: boolean;
  isSaving: boolean;
  error: unknown;
  save: () => void;
}
