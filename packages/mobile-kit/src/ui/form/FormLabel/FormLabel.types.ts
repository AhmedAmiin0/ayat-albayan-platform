export interface FormLabelProps {
  children: string;
  /** Draws the «*»; a screen reader hears the label without it, the hint says it is required. */
  required?: boolean;
}
