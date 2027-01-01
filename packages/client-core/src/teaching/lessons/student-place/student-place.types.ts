import type { PlaceAction, PlacedLesson, PlacePreview, PlaceScope } from '@ab/schedule';
import type { QueryKey } from '@tanstack/react-query';
import type { Call } from '../../../core/http';

/** The texts of ar.json `lessons.place` the two apps share. */
export interface PlaceWords {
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

export interface PlaceTold {
  action: PlaceAction;
  isTold: boolean;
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
  preview: PlacePreview | undefined;
  hasPreviewFailed: boolean;
  retryPreview: () => void;
  isReady: boolean;
  isSaving: boolean;
  error: unknown;
  save: () => void;
}
