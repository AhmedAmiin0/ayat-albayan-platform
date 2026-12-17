import type { MoveValue } from '@ab/client-core';

export interface MoveFieldsProps {
  value: MoveValue;
  set: (patch: Partial<MoveValue>) => void;
  times: readonly string[];
  /** The first day offered (the server's today in her zone). */
  floor: string;
}
