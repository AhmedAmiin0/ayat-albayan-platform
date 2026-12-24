/** A chip that needs a look: `act` for a time the course cannot always have (busy in a week). */
export type ChipTone = 'act';

export interface ChipOption<V extends string> {
  value: V;
  label: string;
  disabled?: boolean;
  /** A second, smaller line inside the chip; part of the radio's name. */
  detail?: string | undefined;
  tone?: ChipTone | undefined;
}

export interface RadioChipsProps<V extends string> {
  /** Radio group name (unique per form). */
  name: string;
  legend: string;
  /** The legend is already said beside the group: read, not drawn. */
  legendHidden?: boolean;
  options: readonly ChipOption<V>[];
  value: V | null;
  onChange: (value: V) => void;
  required?: boolean;
  disabled?: boolean | undefined;
  /** The last submit attempt found it missing. */
  invalid?: boolean | undefined;
  /** Equal-width chips in rows of the same count on a phone; long labels wrap inside a chip. */
  equal?: boolean;
  /** One scrolling row on a phone instead of wrapping into many (a week of day chips). */
  scroll?: boolean;
  /** The id of what describes the choice (a live region of notes): the group's aria-describedby. */
  describedBy?: string | undefined;
}

export type ChipLook = Pick<RadioChipsProps<string>, 'equal' | 'scroll' | 'invalid'> & {
  tone?: ChipTone | undefined;
  /** The chip carries a detail line under its label. */
  stacked?: boolean;
};
