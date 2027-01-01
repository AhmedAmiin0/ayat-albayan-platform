export interface LiveBarProps {
  testID: string;
  title: string;
  meta: string;
  /** The title and the line under it, read as one. */
  label: string;
  action: string;
  /** The button's spoken name, when its label repeats on the screen. */
  actionLabel?: string | undefined;
  onAction: () => void;
  busy?: boolean | undefined;
  /** Beside a bar that matters more: the outlined button. */
  quiet?: boolean | undefined;
}
