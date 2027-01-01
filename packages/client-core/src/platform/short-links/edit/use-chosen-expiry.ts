import { useState } from 'react';
import type { LinkExpiry } from '../link-form';

interface ChosenExpiry {
  expiry: LinkExpiry;
  choose: (next: LinkExpiry) => void;
}

/** The server's default until the person picks, so rules that arrive late never undo a choice. */
export function useChosenExpiry(defaultDays: number): ChosenExpiry {
  const [chosen, choose] = useState<LinkExpiry | null>(null);
  const expiry: LinkExpiry = chosen ?? { kind: 'days', days: defaultDays };
  return { expiry, choose };
}
