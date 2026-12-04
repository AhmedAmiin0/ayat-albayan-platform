import type { BodySlot } from '@ab/shared';

export interface ParamFieldProps {
  slot: BodySlot;
  label: string;
  /** False for a lesson time: it comes from the lesson picked. */
  editable: boolean;
  /** The slot that takes free text, if the template has one. */
  free: BodySlot | null;
  body: string;
  value: string;
  onChange: (value: string) => void;
}
