export interface LiveBarProps {
  title: string;
  meta: string;
  /** The line under the title moves by itself (minutes): not announced. */
  ticking?: boolean | undefined;
  /** Beside a bar that matters more: the outlined button. */
  quiet?: boolean | undefined;
  action: string;
  /** The button's spoken name, when its label repeats on the page. */
  actionLabel?: string | undefined;
  onAction: () => void;
  busy?: boolean | undefined;
}
