import type { StatusStyle } from '@ab/money';
import type { SegmentOption } from '@ab/web-kit/components/ui/form/SegmentedControl';

export interface TabOption<V extends string> extends SegmentOption<V> {
  /** Vertical fihris only: a hairline before this tab to group it (docs/07 §9). */
  separatorBefore?: boolean;
  /** The tab's spoken name when the word and count say less. */
  ariaLabel?: string;
  /** An unread count drawn as a green badge (none = no badge); `count` stays a neutral total. */
  badge?: number;
  /** A status mark before the word: a shape as well as a colour (docs/07 §6), never spoken. */
  mark?: StatusStyle;
}

export interface TabsProps<V extends string> {
  label: string;
  tabs: TabOption<V>[];
  value: V;
  onChange: (value: V) => void;
  /**
   * horizontal: profile tabs, the selected one sits on a 2px green underline that fades in
   * (docs/07 .tabs).
   * vertical: a fihris filter (inbox status) with dotted leaders and counts like page numbers;
   * it turns into horizontal chips below 900px.
   */
  orientation?: 'horizontal' | 'vertical';
  className?: string;
  /**
   * Gives each tab an id and the selected one `aria-controls` its panel (tabIds), so the panel can
   * be `aria-labelledby` its tab. Without it the tabs carry no ids (as before).
   */
  idPrefix?: string;
  /** Keeps a sideways strip's selected tab in view (keepInStrip); on by default for horizontal. */
  followSelected?: boolean;
}
