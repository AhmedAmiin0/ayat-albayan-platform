import type { NumberPurpose } from '@ab/catalog';

/** A wa_numbers row as the teacher chat picker reads it. */
export interface PickerNumber {
  id: string;
  label: string;
  purpose: NumberPurpose;
  enabled: boolean;
}
