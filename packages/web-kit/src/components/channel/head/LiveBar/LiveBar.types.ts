export interface LiveBarProps {
  title: string;
  meta: string;
  action: string;
  /** The button's spoken name, when its label repeats on the page. */
  actionLabel?: string | undefined;
  onAction: () => void;
  busy?: boolean | undefined;
}
