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
export const SCOPE_LABEL: Record<PlaceAction, string> = {
  add: words.scopeAdd,
  remove: words.scopeRemove,
};
