import type { KeyboardEvent } from 'react';

/** Next tab = inline-end: the LEFT arrow in RTL, the RIGHT arrow in LTR. */
const STEP_RTL: Record<string, number> = {
  ArrowLeft: 1,
  ArrowDown: 1,
  ArrowRight: -1,
  ArrowUp: -1,
};
const STEP_LTR: Record<string, number> = { ...STEP_RTL, ArrowLeft: -1, ArrowRight: 1 };
const isLtr = (el: Element) => el.closest('[dir]')?.getAttribute('dir') === 'ltr';

/** Arrow keys in a tablist: select the next or previous tab along the reading direction. */
export function tabKeyDown<V extends string>(
  values: readonly V[],
  value: V,
  onChange: (value: V) => void,
): (e: KeyboardEvent<HTMLElement>) => void {
  return (e) => {
    const step = (isLtr(e.currentTarget) ? STEP_LTR : STEP_RTL)[e.key];
    if (step === undefined) return;
    e.preventDefault();
    const to = (values.indexOf(value) + step + values.length) % values.length;
    const next = values[to];
    if (next === undefined) return;
    onChange(next);
    e.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')[to]?.focus();
  };
}
