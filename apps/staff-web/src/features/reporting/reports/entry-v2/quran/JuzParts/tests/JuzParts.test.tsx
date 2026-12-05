import { fireEvent, render, screen, within } from '@testing-library/react';
import { addJuzParts, emptyContent, MAX_JUZ_PARTS, type ReportContent } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { JuzParts } from '@/features/reporting/reports/entry-v2/quran/JuzParts';

const v2 = t.reports.v2;
const p = v2.picker;
const rate = (label: string) => v2.rateOf.replace('{title}', label);

function renderParts(content: ReportContent) {
  const setContent = vi.fn<(change: (c: ReportContent) => ReportContent) => void>();
  render(<JuzParts name="r-1-new" kind="new" content={content} setContent={setContent} />);
  const applied = () => setContent.mock.calls.at(-1)?.[0](content);
  return { applied };
}

const twoTracks = addJuzParts(addJuzParts(emptyContent(), { kind: 'revision', juz: [1] }), {
  kind: 'new',
  juz: [30, 29],
});

describe('the whole-juz parts of a track', () => {
  it('lists only this track’s juz, each with its name and pages', () => {
    renderParts(twoTracks);
    expect(screen.getByText('الجزء 30 (عم)')).toBeTruthy();
    expect(screen.getByText('الجزء 29 (تبارك)')).toBeTruthy();
    expect(screen.queryByText('الجزء 1 (الم)')).toBeNull();
    expect(screen.getByText('ص 582–604')).toBeTruthy();
  });

  it('grading a juz changes only that part', () => {
    const { applied } = renderParts(twoTracks);
    const group = screen.getByRole('group', { name: rate('الجزء 29 (تبارك)') });
    fireEvent.click(within(group).getByRole('radio', { name: t.enums.grade.excellent }));
    expect(applied()?.juzParts).toEqual([
      { kind: 'revision', juz: 1, grade: null },
      { kind: 'new', juz: 30, grade: null },
      { kind: 'new', juz: 29, grade: 'excellent' },
    ]);
  });

  it('removing a juz drops only that part', () => {
    const { applied } = renderParts(twoTracks);
    const [first] = screen.getAllByRole('button', { name: v2.removeJuz });
    if (first) fireEvent.click(first);
    expect(applied()?.juzParts.map((part) => part.juz)).toEqual([1, 29]);
  });

  it('«add a whole juz» opens this track’s picker; its pick joins the track', () => {
    const { applied } = renderParts(twoTracks);
    fireEvent.click(screen.getByRole('button', { name: v2.addJuz }));
    const dialog = screen.getByRole('dialog', { name: `${p.juzTitle} · ${v2.segment.new}` });
    const juz = (name: RegExp) => within(dialog).getByRole('button', { name });
    expect(juz(/^الجزء 30 /)).toHaveProperty('disabled', true);
    fireEvent.click(juz(/^الجزء 1 /));
    fireEvent.click(juz(/^الجزء 2 /));
    fireEvent.click(within(dialog).getByRole('button', { name: p.done }));
    expect(applied()?.juzParts.slice(3)).toEqual([
      { kind: 'new', juz: 1, grade: null },
      { kind: 'new', juz: 2, grade: null },
    ]);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('a full report says so instead of offering another juz', () => {
    const all = Array.from({ length: MAX_JUZ_PARTS }, (_, i) => i + 1);
    renderParts(addJuzParts(emptyContent(), { kind: 'revision', juz: all }));
    expect(screen.queryByRole('button', { name: v2.addJuz })).toBeNull();
    expect(screen.getByText(v2.juzFull.replace('{max}', String(MAX_JUZ_PARTS)))).toBeTruthy();
  });
});
