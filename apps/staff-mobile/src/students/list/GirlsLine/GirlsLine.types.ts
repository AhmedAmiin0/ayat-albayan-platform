import type { GirlsAnswer } from '@ab/client-core';

export interface GirlsLineProps {
  answer: GirlsAnswer;
  isFilterOn: boolean;
  onShow: () => void;
}
