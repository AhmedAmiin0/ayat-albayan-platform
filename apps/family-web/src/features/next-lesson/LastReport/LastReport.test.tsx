import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { kid } from '@ab/web-kit/testing';
import { renderAt } from '@/test/render-at';
import { LastReport } from './LastReport';

const S = t.portal.lessonScreen;
const prepare = (over: object = {}) => ({
  homework: 'حفظ سورة الملك من الآية 1 إلى 10',
  next_plan: '  ',
  report_id: 'r1',
  lesson_starts_at: '2026-12-15T16:00:00.000Z',
  ...over,
});

describe('«آخر تقرير» on the student lesson screen (docs/72 Part 7 item 7)', () => {
  it('the report’s lesson date on the student’s clock, its homework, and the way to it', async () => {
    renderAt(<LastReport student={kid()} prepare={prepare()} />);
    expect(await screen.findByRole('heading', { name: S.lastReport })).toBeTruthy();
    expect(screen.getByText(/الثلاثاء/)).toBeTruthy();
    expect(screen.getByText('حفظ سورة الملك من الآية 1 إلى 10')).toBeTruthy();
    expect(screen.queryByText(t.portal.nextPlan)).toBeNull();
    const open = screen.getByRole('link', { name: t.portal.openReport });
    expect(open.getAttribute('href')).toBe('/report/r1?studentId=s1');
  });

  it('a report with no texts and no lesson date still offers the report', async () => {
    const bare = prepare({ homework: null, lesson_starts_at: null });
    renderAt(<LastReport student={kid()} prepare={bare} />);
    expect(await screen.findByRole('link', { name: t.portal.openReport })).toBeTruthy();
    expect(screen.queryByRole('term')).toBeNull();
    expect(screen.queryByText(/تقرير حلقة/)).toBeNull();
  });
});
