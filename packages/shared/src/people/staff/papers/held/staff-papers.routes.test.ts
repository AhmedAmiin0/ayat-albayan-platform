import { describe, expect, it } from 'vitest';
import { staffPaperRoutes } from './staff-papers.routes';

describe('DELETE /hr/staff/:id/papers/:paperId', () => {
  it('is asked only by a page that says whether it showed the paper as waiting', () => {
    const { query } = staffPaperRoutes.remove;
    for (const seen of ['waiting', 'accepted']) expect(query.parse({ seen })).toEqual({ seen });
    expect([{}, { seen: 'ended' }].map((q) => query.safeParse(q).success)).toEqual([false, false]);
  });
});
