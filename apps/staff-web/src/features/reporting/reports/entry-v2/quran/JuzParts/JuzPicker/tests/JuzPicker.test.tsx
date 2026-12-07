import { fireEvent, render, screen } from '@testing-library/react';
import { addJuzParts, emptyContent, MAX_JUZ_PARTS, type ReportContent } from '@ab/shared';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { JuzPicker } from '@/features/reporting/reports/entry-v2/quran/JuzParts/JuzPicker';

const v2 = t.reports.v2;
const p = v2.picker;
const juz = (n: number) => screen.getByRole('button', { name: new RegExp(`^الجزء ${n} `) });

function openPicker(content: ReportContent = emptyContent()) {
  const onDone = vi.fn();
  const onClose = vi.fn();
  render(<JuzPicker kind="revision" content={content} onDone={onDone} onClose={onClose} />);
  return { onDone, onClose };
}

describe('«اختر الأجزاء» picker', () => {
  it('names the track, hints at several juz and lists all 30 with their names', () => {
    openPicker();
    expect(
      screen.getByRole('dialog', { name: `${p.juzTitle} · ${v2.segment.revision}` }),
    ).toBeTruthy();
    expect(screen.getByText(p.juzHint)).toBeTruthy();
    expect(screen.getAllByRole('listitem')).toHaveLength(30);
    expect(screen.getByRole('button', { name: 'الجزء 30 عم' })).toBeTruthy();
    expect(screen.getByRole('button', { name: p.done })).toHaveProperty('disabled', true);
  });

  it('ticks several juz, counts them and returns them in tap order', () => {
    const { onDone } = openPicker();
    for (const n of [30, 29, 28]) fireEvent.click(juz(n));
    fireEvent.click(juz(28));
    expect(juz(28).getAttribute('aria-pressed')).toBe('false');
    expect(juz(30).getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText(p.juzSelectedCount.replace('{n}', '2'))).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: p.done }));
    expect(onDone).toHaveBeenCalledWith([30, 29]);
  });

  it('a juz the track already has says so and cannot be ticked', () => {
    openPicker(addJuzParts(emptyContent(), { kind: 'revision', juz: [30] }));
    const done = screen.getByRole('button', { name: `الجزء 30 عم ${p.onTrack}` });
    expect(done).toHaveProperty('disabled', true);
    expect(juz(29)).toHaveProperty('disabled', false);
  });

  it('more ticked than the report holds: says how many fit before «تمّ»', () => {
    const many = Array.from({ length: MAX_JUZ_PARTS - 1 }, (_, i) => i + 1);
    openPicker(addJuzParts(emptyContent(), { kind: 'new', juz: many }));
    fireEvent.click(juz(1));
    expect(screen.queryByText(p.overCap.replace('{left}', '1'))).toBeNull();
    fireEvent.click(juz(2));
    expect(screen.getByText(p.overCap.replace('{left}', '1')).getAttribute('role')).toBe('status');
  });

  it('cancel closes without a change', () => {
    const { onDone, onClose } = openPicker();
    fireEvent.click(juz(1));
    fireEvent.click(screen.getByRole('button', { name: p.cancel }));
    expect(onClose).toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });
});
