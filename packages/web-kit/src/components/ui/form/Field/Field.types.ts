import type { ReactNode } from 'react';

/** Spread onto the control: links it to the label, hint and error. */
export interface FieldControlProps {
  id: string;
  'aria-describedby'?: string;
  'aria-invalid'?: true;
  'aria-required'?: true;
}

export interface FieldProps {
  label: string;
  /** Control id; generated when omitted. */
  id?: string;
  hint?: string;
  /**
   * Adds the « *» mark (aria-hidden, beside the label) and aria-required; pair the form with a
   * RequiredLegend.
   */
  required?: boolean;
  /** Shown under the field (13px cinnabar + struck glyph) and marks the control aria-invalid. */
  error?: string;
  /** Render the control with the wiring: `{(p) => <Input {...p} value=… />}`. */
  children: (control: FieldControlProps) => ReactNode;
}

/** The wired control props and the ids of the hint and error lines. */
export interface FieldWiring {
  control: FieldControlProps;
  controlId: string;
  hintId: string;
  errorId: string;
}
