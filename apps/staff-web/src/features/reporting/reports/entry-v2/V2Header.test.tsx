import { lessonWhenAt } from '@ab/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { formResponse } from '@/features/reporting/reports/report-fixture';
import { V2Header } from './V2Header';

const CLOCK = { cycle: '12', locale: 'ar' } as const;

function entryOf(form: ReturnType<typeof formResponse>) {
  const entry = form.entries[0];
  if (!entry) throw new Error('fixture without an entry');
  return entry;
}

describe('V2Header lesson time', () => {
  it('shows the start in the zone the page passes, not the student zone', () => {
    const form = formResponse();
    const start = new Date(form.lesson.starts_at);
    render(<V2Header lesson={form.lesson} entry={entryOf(form)} tz="Europe/London" />);
    expect(screen.getByText(lessonWhenAt(start, { tz: 'Europe/London', ...CLOCK }))).toBeTruthy();
    expect(screen.queryByText(lessonWhenAt(start, { tz: 'Asia/Riyadh', ...CLOCK }))).toBeNull();
  });

  it('keeps the same instant across zones a day apart', () => {
    const form = formResponse();
    const start = new Date(form.lesson.starts_at);
    render(<V2Header lesson={form.lesson} entry={entryOf(form)} tz="Pacific/Kiritimati" />);
    const far = lessonWhenAt(start, { tz: 'Pacific/Kiritimati', ...CLOCK });
    expect(screen.getByText(far)).toBeTruthy();
  });
});
