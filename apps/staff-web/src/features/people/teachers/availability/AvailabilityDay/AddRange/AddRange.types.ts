export interface AddRangeProps {
  /** A day with no ranges says so and shows a labelled button instead of the icon. */
  empty: boolean;
  label: string;
  onAdd: () => void;
}
