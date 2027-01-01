import { useState } from 'react';
import type { WhoFieldProps } from './WhoField.types';
import { whoSelect } from './who-field.helpers';

const NONE: readonly unknown[] = [];

/** Whoever was off the list and is on it again is free: what a save said of them before is over. */
export function useWhoField({ field, ...props }: WhoFieldProps) {
  const { value, meta } = field.state;
  const { errors: issues } = meta;
  const [over, setOver] = useState(NONE);
  if (props.accounts.isGone(value) && over !== issues) setOver(issues);
  const said = over === issues ? NONE : issues;
  const { waiting, failed, retry } = props.accounts;
  const select = whoSelect({ ...props, value, onChange: field.handleChange, issues: said });
  return { select, waiting, failed, retry };
}
