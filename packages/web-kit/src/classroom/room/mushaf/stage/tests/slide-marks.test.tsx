import { fireEvent, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import {
  drawn,
  GUARDIAN,
  LEAD,
  openStage,
  PUPIL,
  word,
} from '@ab/web-kit/classroom/room/mushaf/testing/mushaf-stage.fixture';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { slideOver } from '@ab/web-kit/classroom/room/slide/testing/slide-over';

const LINE = ['1:1:1', '1:1:2', '1:1:3'];
const slide = (keys = LINE) => slideOver(keys.map(word));
const marked = () => LINE.map((key) => word(key).dataset.mark);

describe('sliding over the shared mushaf page (docs/82 §5)', () => {
  it('a leader marks each crossed word; a second slide keeps them; a tap still toggles', async () => {
    openStage({ me: LEAD });
    await drawn();
    expect(screen.getByText(t.bookRoom.slideHint)).toBeTruthy();
    slide();
    slide();
    expect(marked()).toEqual(['mistake', 'mistake', 'mistake']);
    fireEvent.click(word('1:1:2'));
    expect(marked()).toEqual(['mistake', undefined, 'mistake']);
  });

  it('a student slides only once the teacher allows it, and then points or shades', async () => {
    const { fromLead } = openStage({ me: PUPIL });
    await drawn();
    slide();
    expect(word('1:1:3').dataset.pointed).toBeUndefined();
    fromLead({ t: 'perm', student: true });
    slide();
    expect(word('1:1:3').dataset.pointed).toBe('me');
    fireEvent.click(screen.getByTestId('mushaf-tool-shade'));
    slide();
    expect([word('1:1:1').dataset.shaded, marked()]).toEqual([
      'true',
      [undefined, undefined, undefined],
    ]);
  });

  it('a guardian only watches', async () => {
    openStage({ me: GUARDIAN });
    await drawn();
    slide();
    const shown = LINE.map(word).map(({ dataset }) => [
      dataset.mark,
      dataset.pointed,
      dataset.shaded,
    ]);
    expect(shown).toEqual(LINE.map(() => [undefined, undefined, undefined]));
    // The page keeps its own touch behaviour: nothing to slide for.
    const page = word('1:1:1').closest('[lang="ar"]');
    expect(page?.className).toContain('max-w-3xl');
    expect(page?.className).not.toMatch(/touch-|select-none/);
  });
});
