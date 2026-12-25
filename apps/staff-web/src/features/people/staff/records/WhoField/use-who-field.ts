import { useState } from 'react';
import type { WhoFieldProps } from './WhoField.types';
import { whoSelect } from './who-field.helpers';

const NONE: readonly unknown[] = [];

/** Whoever was off the list and is on it again is free: what a save said of them before is over. */
export function useWhoField(props: WhoFieldProps) {
  const { accounts, value, issues } = props;
  const [over, setOver] = useState(NONE);
  if (accounts.isGone(value) && over !== issues) setOver(issues);
  return whoSelect({ ...props, issues: over === issues ? NONE : issues });
}
