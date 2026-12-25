import type { ListAnswer } from '@/features/people/students/list/girls/girls.types';
import type { StudentsSearch } from '@/features/people/students/list/search';
import type { RefObject } from 'react';

export interface GirlsNoticeProps {
  view: StudentsSearch;
  answer: ListAnswer;
  onChange: (next: StudentsSearch) => void;
}

export interface GirlsNoticeState {
  box: RefObject<HTMLDivElement | null>;
  /** How many girls a man teaches now, while the filter does not show them. */
  waiting: string | undefined;
  /** The filter is still on, but the rule it belongs to is off. */
  isGone: boolean;
  isHidden: boolean;
  showThem: () => void;
}
