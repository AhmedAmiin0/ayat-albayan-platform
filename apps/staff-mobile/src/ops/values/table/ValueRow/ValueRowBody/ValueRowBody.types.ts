export interface ValueRowBodyProps {
  label: string;
  value: string;
  saving?: boolean | undefined;
  /** The row opens a sheet: a chevron after the value. */
  opens: boolean;
}
