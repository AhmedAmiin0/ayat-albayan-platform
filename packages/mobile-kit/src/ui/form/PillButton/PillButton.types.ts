import type { Glyph, Tone } from '@ab/money';
import type { useTheme } from '../../../theme';

export interface FilterPill<V extends string> {
  value: V;
  /** ar.json word: t.leads.filterAll, t.enums.leadStatus.new… */
  label: string;
  /** Status filters carry their status shape: spread leadStatusStyle[s]. */
  tone?: Tone;
  glyph?: Glyph;
  /** Only a number the API returned (e.g. `total` of that filtered list). Never invent one. */
  count?: number;
  /** The count is also in the pill's spoken name; none while 0. */
  badge?: { count: number; label: string };
  /** Shown but not choosable; a hint beside it says where it lives. */
  disabled?: boolean;
}

export interface PillButtonProps<V extends string> {
  item: FilterPill<V>;
  selected: boolean;
  /** A radio (sets a value) instead of a tab. */
  radio: boolean;
  /** The tighter pill of a strip made to fit one row (FilterPills `fit`). */
  tight: boolean;
  onPress: (value: V) => void;
}

export type Colors = ReturnType<typeof useTheme>['color'];
