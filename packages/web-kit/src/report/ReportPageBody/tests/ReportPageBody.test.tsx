import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { emptyContent } from '@ab/shared';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { pageView } from '@ab/web-kit/report/page.fixture';
import { ReportPageBody } from '@ab/web-kit/report/ReportPageBody';

const bare = () => {
  const view = pageView();
  return {
    ...view,
    report: {
      ...view.report,
      form_version: 2 as const,
      content: emptyContent(),
      grade_overall: null,
      homework: null,
      notes: null,
    },
  };
};

describe('ReportPageBody: the lesson number', () => {
  it("shows the lesson's place in its package beside the teacher", () => {
    const view = pageView();
    const lesson = { ...view.lesson, slot: { position: 10, total: 12 } };
    render(<ReportPageBody view={{ ...view, lesson }} />);
    expect(screen.getByText('الحلقة 10 من 12 · المعلم/ة: أبرار')).toBeTruthy();
  });
});

describe('ReportPageBody: empty items are left out', () => {
  it('a report with only its attendance shows no empty row, label or placeholder', () => {
    render(<ReportPageBody view={bare()} />);
    expect(screen.getAllByRole('definition')).toHaveLength(2);
    for (const label of [t.reports.v2.overall, t.reports.v2.homework, t.reports.v2.nextTitle])
      expect(screen.queryByText(label)).toBeNull();
    expect(screen.queryByText(t.mobileAdmin.reports.noContent)).toBeNull();
    expect(screen.queryByText('—')).toBeNull();
  });

  it('a track note and a segment without a grade show as their own rows', () => {
    const view = bare();
    view.report.content = {
      ...emptyContent(),
      segments: [{ kind: 'new', surah: 112, from: 1, to: 4, grade: null }],
      notes: { recited: null, new: 'من الآية ١', revision: null },
    };
    render(<ReportPageBody view={view} />);
    expect(screen.getByText('من الآية ١')).toBeTruthy();
    expect(screen.getByText(/سورة الإخلاص/)).toBeTruthy();
  });
});
