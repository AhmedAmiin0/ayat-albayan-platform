import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { aLine, heightOf, middleOf } from './slide-line.fixture';

const at = (key: string) => ({ clientY: heightOf(key) });
const SECOND = { pointerId: 2, isPrimary: false };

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

  it('a mouse does not wait: it marks in any direction at once', () => {
    const l = aLine();
    const pointer = { pointerType: 'mouse' };
    l.down('a', pointer);
    l.moveTo(middleOf('a'), { ...pointer, ...at('e') });
    expect(l.crossed()).toEqual(['a', 'e']);
  });
});

describe('a stylus scrolls the page as a finger does (docs/82 §5)', () => {
  const PEN = { pointerType: 'pen' };

  it('moving down the page marks nothing, on whichever words it passes', () => {
    const l = aLine();
    l.down('a', PEN);
    l.moveTo(middleOf('a'), { ...PEN, ...at('e') });
    l.moveTo(middleOf('d'), { ...PEN, ...at('e') });
    expect([l.crossed(), l.end.mock.calls]).toEqual([[], []]);
  });

  it('it waits for the threshold sideways, then the words on the way there are set too', () => {
    const l = aLine();
    l.down('a', { ...PEN, clientX: 39 });
    l.moveTo(49, PEN);
    expect(l.crossed()).toEqual([]);
    l.moveTo(51, PEN);
    expect(l.crossed()).toEqual(['a', 'b']);
  });

  it('a slide that has started may go on to another line', () => {
    const l = aLine();
    l.down('a', PEN);
    l.moveTo(middleOf('b'), PEN);
    l.moveTo(middleOf('b'), { ...PEN, ...at('f') });
    expect(l.crossed()).toEqual(['a', 'b', 'f']);
  });
});

describe('two fingers are a pinch, never a slide (docs/82 §5)', () => {
  it('the second finger ends the press of the first one', () => {
    const l = aLine();
    l.down('a');
    l.down('d', SECOND);
    l.moveTo(middleOf('c'));
    l.moveTo(middleOf('b'), SECOND);
    expect(l.crossed()).toEqual([]);
  });

  it('also when the second finger lands beside the page', () => {
    const l = aLine();
    l.down('a');
    fireEvent.pointerDown(document.body, { ...SECOND, pointerType: 'touch' });
    l.moveTo(middleOf('c'));
    expect(l.crossed()).toEqual([]);
  });

  it('a page that left the screen in the middle of a slide is not ended by a later press', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('b'));
    l.leave();
    fireEvent.pointerDown(document.body, { pointerType: 'touch' });
    expect(l.end).not.toHaveBeenCalled();
  });

  it('ends a slide under way once; the next single finger slides again', () => {
    const l = aLine();
    l.down('a');
    l.moveTo(middleOf('b'));
    l.down('d', SECOND);
    l.moveTo(middleOf('c'));
    expect(l.crossed()).toEqual(['a', 'b']);
    expect(l.end).toHaveBeenCalledTimes(1);
    l.up();
    l.down('c');
    l.moveTo(middleOf('d'));
    expect(l.crossed()).toEqual(['a', 'b', 'c', 'd']);
  });
});
