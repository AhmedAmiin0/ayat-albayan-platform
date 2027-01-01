import { describe, expect, it } from 'vitest';
import { aLine, middleOf } from './slide-line.fixture';

describe('a slide across the words (docs/82 §5)', () => {
  it('starts at the second word: then the first is set too, then each as it is crossed', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('a') + 10);
    expect(l.crossed()).toEqual([]);
    l.moveTo(middleOf('b'));
    expect(l.crossed()).toEqual(['a', 'b']);
    l.moveTo(middleOf('c'));
    expect(l.crossed()).toEqual(['a', 'b', 'c']);
    l.up();
    expect(l.end).toHaveBeenCalledTimes(1);
  });

  it('a fast move marks the words between its two points', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('d'));
    expect(l.crossed()).toEqual(['a', 'b', 'c', 'd']);
  });

  it('a gap between words is no word, and staying on one says it once', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(45);
    expect(l.crossed()).toEqual([]);
    l.moveTo(middleOf('b'));
    l.moveTo(middleOf('b') + 5);
    expect(l.crossed()).toEqual(['a', 'b']);
  });

  it('swallows the click that follows a slide, and only that one', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('b'));
    l.up();
    l.click('b');
    expect(l.tap).not.toHaveBeenCalled();
    l.down('b');
    l.up();
    l.click('b');
    expect(l.tap).toHaveBeenCalledExactlyOnceWith('b');
  });

  it('a touch that stays on one word is still a tap', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('a') + 8);
    l.up();
    l.click('a');
    expect(l.tap).toHaveBeenCalledExactlyOnceWith('a');
    expect([l.crossed(), l.end.mock.calls]).toEqual([[], []]);
  });

  it('keyboard and screen reader use does not change: a click alone taps', () => {
    const l = aLine();
    l.click('c');
    expect(l.tap).toHaveBeenCalledExactlyOnceWith('c');
  });
});

describe('what is not a slide', () => {
  it('a second finger neither starts nor moves one', () => {
    const l = aLine();
    const second = { pointerId: 2, isPrimary: false };
    l.down('a', second);
    l.moveTo(middleOf('c'), second);
    expect(l.crossed()).toEqual([]);
    l.down('a');
    l.moveTo(middleOf('d'), second);
    expect(l.crossed()).toEqual([]);
  });

  it('the right button does not slide', () => {
    const l = aLine();
    l.down('a', { button: 2, buttons: 2 });
    l.moveTo(middleOf('c'), { buttons: 2 });
    expect(l.crossed()).toEqual([]);
  });

  it('a slide keeps the pointer, so a release outside the page ends it there; a tap does not', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('a') + 5);
    expect(l.capture).not.toHaveBeenCalled();
    l.moveTo(middleOf('c'));
    expect(l.capture).toHaveBeenCalledExactlyOnceWith(1);
  });

  it('a mouse released outside the page ends it: moving back marks nothing', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('b'));
    l.moveTo(middleOf('c'), { buttons: 0 });
    l.moveTo(middleOf('d'));
    expect(l.crossed()).toEqual(['a', 'b']);
    expect(l.end).toHaveBeenCalledTimes(1);
  });

  it('a cancelled slide ends there: the words already crossed stay set', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('b'));
    l.cancel();
    l.moveTo(middleOf('d'));
    expect(l.crossed()).toEqual(['a', 'b']);
    expect(l.end).toHaveBeenCalledTimes(1);
  });

  it('a page turned in the middle ends it: no word of the new page is marked', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('b'));
    l.turnTo(2);
    l.moveTo(middleOf('d'));
    expect(l.crossed()).toEqual(['a', 'b']);
  });

  it('a viewer who may not mark gets no slide and keeps the page’s own touch behaviour', () => {
    const l = aLine({ on: false });
    l.down('a');
    l.moveTo(middleOf('d'));
    expect(l.crossed()).toEqual([]);
    expect(l.line().className).toBe('');
  });

  it('whoever may mark still scrolls and pinches, and selects no text', () => {
    const { line } = aLine();
    expect(line().className.split(' ').toSorted()).toEqual([
      'select-none',
      'touch-pan-y',
      'touch-pinch-zoom',
    ]);
  });
});
