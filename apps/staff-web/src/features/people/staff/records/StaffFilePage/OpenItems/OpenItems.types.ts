import type { StaffFile } from '@ab/shared';

export interface OpenItemsProps {
  person: StaffFile;
  /** Nothing open is said, unless what is around says enough without it. */
  quiet?: boolean;
}
