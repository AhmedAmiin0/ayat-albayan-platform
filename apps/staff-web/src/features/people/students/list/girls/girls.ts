import { isWomanFilterGone } from '@ab/client-core';
import { counted } from '@ab/core';
import { t } from '@ab/web-kit';
import { setFilter, type StudentsFilters } from '@/features/people/students/list/filters';
import { isUnfiltered, type StudentsSearch } from '@/features/people/students/list/search';
import type { ListAnswer } from './girls.types';

/** Any other filter would hide some of the girls the line counted; only the sort stays. */
export const onlyGirls = (view: StudentsSearch): StudentsSearch => ({
  ...view,
  search: '',
  page: 1,
  filters: { woman: 'needed' },
  columns: {},
});

export const withWoman = (filters: StudentsFilters, isOn: boolean): StudentsFilters =>
  setFilter(filters, 'woman', isOn ? 'needed' : '');

/** The number is there while the rule is on; a filter that is on can always be taken away. */
export const isWomanOffered = (answer: ListAnswer, filters: StudentsFilters): boolean =>
  typeof answer?.girls_with_man === 'number' || filters.woman !== undefined;

/** The filter is on and still means something: the rows are girls a man teaches now. */
export const isShowingGirls = ({ filters }: StudentsSearch, answer: ListAnswer): boolean =>
  filters?.woman !== undefined && !isWomanFilterGone(answer, true);

const isNothingElseOn = (view: StudentsSearch): boolean =>
  isUnfiltered({ ...view, filters: { ...view.filters, woman: undefined } });

/** An empty list is good news only when nothing but this filter made it empty. */
export function emptyWords(view: StudentsSearch, answer: ListAnswer): string {
  const isNobodyLeft = answer?.total === 0 && isShowingGirls(view, answer) && isNothingElseOn(view);
  return isNobodyLeft ? t.genderRule.noneWaiting : t.common.notFound;
}

const LEFT = t.courseCard.left;

/** Nothing for a student without a package. */
export function lessonsLeft(remaining: number | null | undefined): string | undefined {
  if (typeof remaining !== 'number') return undefined;
  return remaining > 0 ? counted(LEFT, remaining) : LEFT.zero;
}
