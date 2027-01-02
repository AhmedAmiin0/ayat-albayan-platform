import { expect, it } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { dealsOf, orderErrorText } from '@/features/sales/pipeline/StagesPage/stages-page.helpers';

const P = t.crm.pipeline;

it.each([
  ['nothing failed', null, null],
  ['the row is gone', new ApiError(404, null), P.stagesPage.gone],
  ['a reason is given', new ApiError(409, { code: 'pipeline_in_use' }), P.errors.pipeline_in_use],
  ['the reason is unknown', new ApiError(409, { code: 'x' }), P.stagesPage.failed],
  ['offline', new TypeError('Failed to fetch'), P.stagesPage.failed],
])('a refused write when %s', (_when, error, words) => {
  expect(orderErrorText(error)).toBe(words);
});

it('the open deals are counted only for who manages', () => {
  expect(dealsOf(null)).toBeNull();
  expect(dealsOf(3)).toBe(P.stagesPage.openDeals.replace('{n}', '3'));
});
