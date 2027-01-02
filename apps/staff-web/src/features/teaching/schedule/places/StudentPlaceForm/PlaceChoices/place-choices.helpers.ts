import type { PlaceLines, StudentPlaceView } from '@ab/client-core';
import type { PlaceAction, PlaceScope } from '@ab/schedule';
import { t } from '@ab/web-kit';

const words = t.lessons.place;

export const SCOPES: readonly { value: PlaceScope; label: string }[] = [
  { value: 'one', label: t.lessons.scope.one },
  { value: 'remaining', label: t.lessons.scope.rule },
];
export const MONEY = [
  { value: 'counted', label: words.counted },
  { value: 'free', label: words.free },
] as const;
/** The text of a line to read before saving. */
export const WARNS = 'font-semibold text-danger';
/** What the choice covers, or why there is none; nothing beside «this lesson only». */
export const coverText = (place: StudentPlaceView, lines: PlaceLines): string | null =>
  lines.owner ?? lines.cover ?? (place.canRepeat ? null : words.oneOnly);
export const SCOPE_LEGEND: Record<PlaceAction, string> = {
  add: words.scopeAdd,
  remove: words.scopeRemove,
};
