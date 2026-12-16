import { fireEvent, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import {
  drawn,
  LEAD,
  openStage,
  stage,
  word,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';

const tool = (name: string) => screen.getByTestId(`mushaf-tool-${name}`);
const marks = () => screen.getByTestId('mushaf-marks');

describe('the teacher marks the shared page', () => {
  it('draws the page: surah heading, words with their keys, ayah ends, the credit', async () => {
    openStage({ me: LEAD });
    await drawn();
    expect(stage().dataset.page).toBe('1');
    expect(screen.getByRole('heading', { name: 'سورة الفاتحة' })).toBeTruthy();
    expect(screen.getAllByTestId('mushaf-word').map((w) => w.dataset.key).slice(0, 5)).toEqual([
      '1:1:1',
      '1:1:2',
      '1:1:3',
      '1:1:4',
      '1:2:1',
    ]);
    const ends = screen.getAllByTestId('mushaf-ayah-end');
    expect(ends.map((e) => [e.dataset.ayah, e.textContent])).toEqual([
      ['1', '\u06DD١'],
      ['2', '\u06DD٢'],
      ['3', '\u06DD٣'],
    ]);
    expect(screen.getByText(t.mushaf.credit)).toBeTruthy();
  });

  it('marks a word with the picked tool, names it in the list, and a second tap clears it', async () => {
    openStage({ me: LEAD });
    await drawn();
    expect(tool('mistake').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(word('1:2:2'));
    expect(word('1:2:2').dataset.mark).toBe('mistake');
    expect(word('1:2:2').getAttribute('aria-label')).toContain(t.mushaf.kinds.mistake);
    const row = within(marks()).getByRole('listitem');
    expect(row.textContent).toContain('لِلَّهِ');
    expect(row.textContent).toContain(t.mushaf.kinds.mistake);
    expect(screen.getByRole('heading', { name: t.mushaf.marks.title.replace('{count}', '١') }));
    fireEvent.click(word('1:2:2'));
    expect(word('1:2:2').dataset.mark).toBeUndefined();
    expect(within(marks()).queryAllByRole('listitem')).toHaveLength(0);
    expect(screen.getByText(t.mushaf.marks.empty)).toBeTruthy();
  });

  it('another kind replaces the mark; the eraser clears the word and its ayah shading', async () => {
    openStage({ me: LEAD });
    await drawn();
    fireEvent.click(tool('tajweed'));
    expect(tool('tajweed').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(word('1:1:1'));
    expect(word('1:1:1').dataset.mark).toBe('tajweed');
    fireEvent.click(tool('note'));
    fireEvent.click(word('1:1:1'));
    expect(word('1:1:1').dataset.mark).toBe('note');
    fireEvent.click(screen.getByRole('button', { name: t.mushaf.shadeAyah.replace('{ayah}', '١') }));
    fireEvent.click(tool('erase'));
    fireEvent.click(word('1:1:1'));
    expect(word('1:1:1').dataset.mark).toBeUndefined();
    expect(word('1:1:2').dataset.shaded).toBeUndefined();
  });

  it('an ayah end or the shade tool shades every word of the verse', async () => {
    openStage({ me: LEAD });
    await drawn();
    const end = screen.getAllByTestId('mushaf-ayah-end')[1];
    if (!end) throw new Error('no ayah end');
    fireEvent.click(end);
    expect(end.getAttribute('aria-pressed')).toBe('true');
    const verse = screen.getAllByTestId('mushaf-word').filter((w) => w.dataset.key?.startsWith('1:2:'));
    expect(verse.map((w) => w.dataset.shaded)).toEqual(['true', 'true', 'true', 'true']);
    expect(word('1:1:1').dataset.shaded).toBeUndefined();
    fireEvent.click(tool('shade'));
    fireEvent.click(word('1:2:3'));
    expect(word('1:2:1').dataset.shaded).toBeUndefined();
  });

  it('points at a word, shows its own pointer label, and a second tap takes it away', async () => {
    openStage({ me: LEAD });
    await drawn();
    fireEvent.click(tool('point'));
    fireEvent.click(word('1:3:1'));
    expect(word('1:3:1').dataset.pointed).toBe('me');
    expect(screen.getByText(t.mushaf.pointer.me)).toBeTruthy();
    fireEvent.click(word('1:3:1'));
    expect(word('1:3:1').dataset.pointed).toBeUndefined();
  });
});
