import type { GirlsAnswer } from '@ab/client-core';
import { useState } from 'react';

/** The last number a page answered: the next filter's page is on its way, the rule is the same. */
export function useKnownGirls(answer: GirlsAnswer): GirlsAnswer {
  const [known, setKnown] = useState<GirlsAnswer>();
  const isNews = answer !== undefined && answer.girls_with_man !== known?.girls_with_man;
  if (isNews) setKnown(answer);
  return isNews ? answer : known;
}
