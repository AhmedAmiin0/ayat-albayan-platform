import { describe, expect, it } from 'vitest';
import { reportPageKeys } from './report.keys';

describe('reportPageKeys', () => {
  it('keeps the key shapes the public report page already caches under', () => {
    expect(reportPageKeys.page('p1')).toEqual(['report-page', 'p1', 'public']);
    expect(reportPageKeys.access('p1')).toEqual(['report-page', 'p1', 'access']);
  });
});
