import { useA11yPref } from '../../../ui/primitives/use-a11y-pref';

export function useSpinner(size: number) {
  const still = useA11yPref('reduceMotion');
  const big = size >= 32 ? 'large' : 'small';
  return { still, big } as const;
}
