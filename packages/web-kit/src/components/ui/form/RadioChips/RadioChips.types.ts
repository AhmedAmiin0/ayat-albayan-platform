export interface RadioChipsProps<V extends string> {
  /** Radio group name (unique per form). */
  name: string;
  legend: string;
  options: readonly { value: V; label: string; disabled?: boolean }[];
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

export type ChipLook = Pick<RadioChipsProps<string>, 'equal' | 'scroll' | 'invalid'>;
