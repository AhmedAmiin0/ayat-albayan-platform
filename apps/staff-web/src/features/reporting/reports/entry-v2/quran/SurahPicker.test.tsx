import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MAX_SEGMENTS } from '@ab/shared';
import { t } from '@ab/web-kit';
import type { PickTarget } from './picker-state';
import { SurahPicker } from './SurahPicker';

const p = t.reports.v2.picker;
const step = (end: string, button: string) =>
  fireEvent.click(within(screen.getByRole('group', { name: end })).getByRole('button', { name: button }));

function openPicker(
  target: PickTarget = { kind: 'new', index: -1, start: { surah: 67, from: 16, to: 30 }, after: 15 },
  room = MAX_SEGMENTS,
) {
  const onDone = vi.fn();
  render(
    <SurahPicker
      title={t.reports.v2.segment.new}
      target={target}
      recent={[67, 68]}
      room={room}
      onDone={onDone}
      onClose={vi.fn()}
    />,
  );
  return onDone;
}

describe('«اختر السورة والآيات» picker', () => {
  it('opens after the last saved ayah and says so', () => {
    openPicker();
    expect(screen.getByRole('dialog', { name: t.reports.v2.segment.new })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('15 آية · الصفحة 563–564 · الجزء 29. يبدأ تلقائيًا بعد آخر حفظ (الآية 15).');
    expect(screen.getByRole('button', { name: /سورة الملك/, pressed: true })).toBeTruthy();
  });

  it('search filters by name or number; no match says so', () => {
    openPicker();
    const search = screen.getByRole('searchbox', { name: p.search });
    fireEvent.change(search, { target: { value: 'القلم' } });
    expect(screen.getAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByRole('button', { name: /سورة القلم/ })).toBeTruthy();
    fireEvent.change(search, { target: { value: '11' } });
    expect(screen.getByRole('button', { name: /سورة هود/ })).toBeTruthy();
    fireEvent.change(search, { target: { value: 'zzz' } });
    expect(screen.getByText(p.noMatch)).toBeTruthy();
  });

  it('steppers stay inside the surah and keep from ≤ to; «تمّ» returns the range', () => {
    const onDone = openPicker();
    step(p.to, p.inc);
    expect(screen.getByRole('spinbutton', { name: p.to })).toHaveProperty('value', '30');
    step(p.from, p.dec);
    step(p.to, p.dec);
    const type = (value: string) => {
      const from = screen.getByRole('spinbutton', { name: p.from });
      fireEvent.change(from, { target: { value } });
      fireEvent.blur(from);
    };
    type('40');
    expect(screen.getByRole('spinbutton', { name: p.from })).toHaveProperty('value', '30');
    type('20');
    fireEvent.click(screen.getByRole('button', { name: p.done }));
    expect(onDone).toHaveBeenCalledWith([{ surah: 67, from: 20, to: 30 }]);
  });

  it('another surah (recent chip) is the whole surah and drops the history line', () => {
    openPicker();
    fireEvent.click(screen.getByRole('button', { name: 'الملك' }));
    fireEvent.click(screen.getByRole('button', { name: 'القلم' }));
    expect(screen.getByRole('status').textContent).toBe('52 آية · الصفحة 564–566 · الجزء 29.');
  });

  it('nothing picked yet: «تمّ» waits for a surah', () => {
    openPicker({ kind: 'new', index: -1, start: null, after: null });
    expect(screen.getByRole('button', { name: p.done })).toHaveProperty('disabled', true);
    fireEvent.click(screen.getByRole('button', { name: /سورة الفاتحة/ }));
    expect(screen.getByRole('button', { name: p.done })).toHaveProperty('disabled', false);
  });

  it('the surah list flows in the dialog body, which is the only scroller', () => {
    openPicker();
    const list = screen.getByRole('button', { name: /سورة الملك/ }).closest('ul');
    expect(list?.className).not.toMatch(/overflow|max-h/);
  });

  describe('several surahs at once', () => {
    const none: PickTarget = { kind: 'new', index: -1, start: null, after: null };
    const tick = (name: RegExp) => fireEvent.click(screen.getByRole('button', { name }));

    it('every tap toggles a surah; «تمّ» returns one whole-surah range per picked surah', () => {
      const onDone = openPicker(none);
      expect(screen.getByText(p.multiHint)).toBeTruthy();
      tick(/سورة الإخلاص/);
      tick(/سورة الفلق/);
      tick(/سورة الناس/);
      expect(screen.getByText(p.selectedCount.replace('{n}', '3'))).toBeTruthy();
      expect(screen.queryByRole('spinbutton', { name: p.from })).toBeNull();
      tick(/سورة الفلق/);
      expect(screen.getByRole('button', { name: /سورة الفلق/, pressed: false })).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: p.done }));
      expect(onDone).toHaveBeenCalledWith([
        { surah: 112, from: 1, to: 4 },
        { surah: 114, from: 1, to: 6 },
      ]);
    });

    it('a single picked surah can still be narrowed with the steppers', () => {
      const onDone = openPicker(none);
      tick(/سورة الملك/);
      step(p.to, p.dec);
      fireEvent.click(screen.getByRole('button', { name: p.done }));
      expect(onDone).toHaveBeenCalledWith([{ surah: 67, from: 1, to: 29 }]);
    });

    it('opens with the suggested surah ticked; unticking all disables «تمّ»', () => {
      openPicker();
      expect(screen.getByRole('button', { name: /سورة الملك/, pressed: true })).toBeTruthy();
      tick(/سورة الملك/);
      expect(screen.getByRole('button', { name: p.done })).toHaveProperty('disabled', true);
    });

    it('editing a part also takes several surahs: the part is the first, the rest are new', () => {
      const start = { surah: 112, from: 1, to: 2 };
      const onDone = openPicker({ kind: 'new', index: 0, start, after: null });
      expect(screen.getByText(p.multiHint)).toBeTruthy();
      tick(/سورة الناس/);
      expect(screen.getByRole('button', { name: /سورة الإخلاص/, pressed: true })).toBeTruthy();
      fireEvent.click(screen.getByRole('button', { name: p.done }));
      expect(onDone).toHaveBeenCalledWith([
        { surah: 112, from: 1, to: 4 },
        { surah: 114, from: 1, to: 6 },
      ]);
    });

    it('more surahs than the report holds: says how many fit before «تمّ»', () => {
      openPicker(none, 2);
      tick(/سورة الإخلاص/);
      tick(/سورة الفلق/);
      expect(screen.queryByText(p.overCap.replace('{left}', '2'))).toBeNull();
      tick(/سورة الناس/);
      const warning = screen.getByText(p.overCap.replace('{left}', '2'));
      expect(warning.getAttribute('role')).toBe('status');
    });
  });
});
