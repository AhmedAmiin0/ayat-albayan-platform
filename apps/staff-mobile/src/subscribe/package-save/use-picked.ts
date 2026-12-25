import type { AskedPackage } from '@ab/client-core';
import { useState } from 'react';

const picksOf = ({ pricing, startsOn, customPrice }: Partial<AskedPackage>) =>
  JSON.stringify([pricing, startsOn, customPrice]);

/** What a person has picked on the form, or nothing while it stands as it opened. */
export function usePicked(entered: AskedPackage | null): AskedPackage | undefined {
  const picks = picksOf(entered ?? {});
  const [opened] = useState(picks);
  return entered && picks !== opened ? entered : undefined;
}
