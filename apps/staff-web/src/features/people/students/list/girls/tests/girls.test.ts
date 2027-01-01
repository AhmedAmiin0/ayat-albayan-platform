import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import {
  emptyWords,
  isWomanOffered,
  lessonsLeft,
  onlyGirls,
} from '@/features/people/students/list/girls/girls';

const WAITING = { search: '', page: 1, filters: { woman: 'needed' } } as const;
const NONE = { total: 0, girls_with_man: 0 };

describe('the girls a man teaches, on the students’ list (R-OPEN-02)', () => {
  it('«اعرضهن»: only this filter, every kind, page 1, and the sort stays', () => {
    const sort = { sort: 'name', dir: 'desc' } as const;
    const view = {
      search: 'جود',
      page: 4,
      filters: { status: 'active', teacher: 'none' },
      columns: { name: 'ج' },
      sort,
    };
    expect(onlyGirls(view)).toEqual({
      search: '',
      page: 1,
      filters: { woman: 'needed' },
      columns: {},
      sort,
    });
  });

  it.each([
    [{ girls_with_man: 3 }, {}, true],
    [{ girls_with_man: 0 }, {}, true],
    [{ girls_with_man: null }, {}, false],
    [{}, {}, false],
    [undefined, {}, false],
    [{ girls_with_man: null }, { woman: 'needed' }, true],
    [undefined, { woman: 'needed' }, true],
  ] as const)('the filter is offered: answer %j with filters %j → %s', (answer, filters, is) => {
    expect(isWomanOffered(answer, filters)).toBe(is);
  });

  it('nobody left under this filter alone: the good news', () => {
    expect(emptyWords(WAITING, NONE)).toBe(t.genderRule.noneWaiting);
  });

  it.each([
    ['another filter', { ...WAITING, filters: { ...WAITING.filters, status: 'active' } }, NONE],
    ['a search', { ...WAITING, search: 'جود' }, NONE],
    ['a column filter', { ...WAITING, columns: { name: 'ج' } }, NONE],
    ['no filter at all', { search: '', page: 1 }, NONE],
    ['a page after the last one', { ...WAITING, page: 2 }, { total: 20, girls_with_man: 20 }],
    ['the rule off', WAITING, { total: 0, girls_with_man: null }],
    ['no answer yet', WAITING, undefined],
  ])('today’s words with %s', (_case, view, answer) => {
    expect(emptyWords(view, answer)).toBe(t.common.notFound);
  });

  it.each([
    [5, 'بقيت 5 حلقات'],
    [1, 'بقيت حلقة واحدة'],
    [2, 'بقيت حلقتان'],
    [11, 'بقيت 11 حلقة'],
    [0, 'لم تبقَ حلقات في الباقة'],
    [null, undefined],
    [undefined, undefined],
  ])('lessons left in a package of %s: %s', (remaining, words) => {
    expect(lessonsLeft(remaining)).toBe(words);
  });
});
