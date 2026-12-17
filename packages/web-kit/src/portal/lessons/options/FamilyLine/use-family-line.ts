import { useClock } from '@ab/web-kit/lib/clock';
import type { FamilyLineProps } from './FamilyLine.types';
import { familyLineView } from './family-line.helpers';

export function useFamilyLine(props: FamilyLineProps) {
  const clock = useClock();
  return { view: familyLineView(props, clock) };
}
