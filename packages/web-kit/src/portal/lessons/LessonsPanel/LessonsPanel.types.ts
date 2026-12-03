import type { PortalStudent } from '@ab/shared';

export interface Props {
  student: PortalStudent;
  /** The page shows the next lesson above the tabs already (the family home): not twice. */
  exceptNext?: boolean;
}
