import type { StudentPlaceView } from '@ab/client-core';
import type { PlaceAction, PlaceScope } from '@ab/schedule';
import { t } from '@ab/mobile-kit';

const words = t.lessons.place;

export const SCOPE_PILLS: readonly { value: PlaceScope; label: string }[] = [
  { value: 'one', label: t.lessons.scope.one },
  { value: 'remaining', label: t.lessons.scope.rule },
];
export const MONEY_PILLS = [
  { value: 'counted', label: words.counted },
  { value: 'free', label: words.free },
] as const;
/** The choices hold still while it saves. */
export const heldPills = <T extends object>(pills: readonly T[], disabled: boolean) =>
  pills.map((pill) => ({ ...pill, disabled }));
/** What the choice covers, or why there is none; nothing beside «this lesson only». */
export const coverText = (place: StudentPlaceView): string | null =>
  place.lines?.owner ?? place.lines?.cover ?? (place.canRepeat ? null : words.oneOnly);
export const SCOPE_LABEL: Record<PlaceAction, string> = {
  add: words.scopeAdd,
  remove: words.scopeRemove,
};
