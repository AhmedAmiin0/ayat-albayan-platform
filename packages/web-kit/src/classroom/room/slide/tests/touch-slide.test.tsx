import { describe, expect, it } from 'vitest';
import { aLine, heightOf, middleOf } from './slide-line.fixture';

const at = (key: string) => ({ clientY: heightOf(key) });

describe('a finger that may still scroll the page (docs/82 §5)', () => {
  it('moving down the page marks nothing, on whichever words it passes', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('a') + 4, { clientY: heightOf('a') + 9 });
    l.moveTo(middleOf('a') + 25, at('e'));
    l.moveTo(middleOf('d'), at('e'));
    l.cancel();
    expect([l.crossed(), l.end.mock.calls]).toEqual([[], []]);
  });

  it('a small sideways shake before it goes down marks nothing either', () => {
    const l = aLine();
    l.down('a', { clientX: 39 });
    l.moveTo(46);
    l.moveTo(46, { clientY: heightOf('a') + 14 });
    expect(l.crossed()).toEqual([]);
  });

  it('once it is past the threshold sideways, the words on the way there are set too', () => {
    const l = aLine();
    l.down('a', { clientX: 39 });
    l.moveTo(49);
    expect(l.crossed()).toEqual([]);
    l.moveTo(51);
    expect(l.crossed()).toEqual(['a', 'b']);
  });

  it('a slide that has started may go on to another line', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('b'));
    l.moveTo(middleOf('b'), at('f'));
    expect(l.crossed()).toEqual(['a', 'b', 'f']);
  });

  it.each(['mouse', 'pen'])('a %s cannot scroll by moving, so it marks in any direction', (by) => {
    const l = aLine();
    const pointer = { pointerType: by };
    l.down('a', pointer);
    l.moveTo(middleOf('a'), { ...pointer, ...at('e') });
    expect(l.crossed()).toEqual(['a', 'e']);
  });
});
