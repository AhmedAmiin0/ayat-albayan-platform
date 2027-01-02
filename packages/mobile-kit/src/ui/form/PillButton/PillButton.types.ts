import type { Glyph, Tone } from '@ab/money';
import type { useTheme } from '../../../theme';

export interface FilterPill<V extends string> {
  value: V;
  /** ar.json word: t.leads.filterAll, t.enums.leadStatus.new… */
  label: string;
  /** Status filters carry their status shape: spread leadStatusStyle[s]. */
  tone?: Tone;
  glyph?: Glyph;
  /** Chosen, the glyph keeps its tone: it says a state of its own beside the choice. */
  keepTone?: boolean;
  /** Only a number the API returned (e.g. `total` of that filtered list). Never invent one. */
  count?: number;
  /** The count is also in the pill's spoken name; none while 0. */
  badge?: { count: number; label: string };
  /** The spoken name when the shown word is short (a weekday's abbreviation). */
  spoken?: string;
  /** Shown but not choosable; a hint beside it says where it lives. */
  disabled?: boolean;
}

/** A filter tab, a radio that sets one value, or a checkbox of a group that picks several. */
export type PillRole = 'tab' | 'radio' | 'checkbox';

export interface PillButtonProps<V extends string> {
  item: FilterPill<V>;
  selected: boolean;
  role: PillRole;
  /** The tighter pill of a strip made to fit one row (FilterPills `fit`). */
  tight: boolean;
  onPress: (value: V) => void;
}

export type Colors = ReturnType<typeof useTheme>['color'];
