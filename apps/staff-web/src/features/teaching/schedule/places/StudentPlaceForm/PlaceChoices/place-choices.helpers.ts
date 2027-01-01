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
export const SCOPE_LEGEND: Record<PlaceAction, string> = {
  add: words.scopeAdd,
  remove: words.scopeRemove,
};
