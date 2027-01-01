import { afterEach, describe, expect, it, vi } from 'vitest';
import { aLine, middleOf } from './slide-line.fixture';
import { aViewport } from './zoom.fixture';

type ALine = ReturnType<typeof aLine>;

const looksOf = (l: ALine): string[] => l.line().className.split(' ').toSorted();
const MARKING = ['select-none', 'touch-pan-y', 'touch-pinch-zoom'];

function slideAcross(l: ALine, pointer: object = {}): void {
  l.down('a', pointer);
  l.moveTo(middleOf('c'), pointer);
  l.up(pointer);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('a page zoomed in is moved by the finger, not marked (docs/82 §5)', () => {
  it.each([1, 1.01])('at a scale of %s it is not zoomed: a finger slides', (scale) => {
    aViewport(scale);
    const l = aLine();
    slideAcross(l);
    expect(l.crossed()).toEqual(['a', 'b', 'c']);
    expect(looksOf(l)).toEqual(MARKING);
  });

  it.each(['touch', 'pen'])('zoomed in, a %s marks nothing by moving', (pointerType) => {
    aViewport(2);
    const l = aLine();
    slideAcross(l, { pointerType });
    expect([l.crossed(), l.end.mock.calls]).toEqual([[], []]);
  });

  it('zoomed in, the browser may move the page in every direction', () => {
    aViewport(2);
    expect(looksOf(aLine())).toEqual(['select-none']);
  });

  it('zoomed in, a tap still marks', () => {
    aViewport(2);
    const l = aLine();
    l.down('b');
    l.up();
    l.click('b');
    expect(l.tap).toHaveBeenCalledExactlyOnceWith('b');
  });

  it('zoomed in, a mouse still slides', () => {
    aViewport(2);
    const l = aLine();
    slideAcross(l, { pointerType: 'mouse' });
    expect(l.crossed()).toEqual(['a', 'b', 'c']);
  });
});

describe('the zoom changes while the page is open (docs/82 §5)', () => {
  it('a pinch takes the slide away and zooming back out gives it again', () => {
    const viewport = aViewport(1);
    const l = aLine();
    viewport.zoomTo(1.5);
    slideAcross(l);
    expect([l.crossed(), looksOf(l)]).toEqual([[], ['select-none']]);
    viewport.zoomTo(1);
    slideAcross(l);
    expect([l.crossed(), looksOf(l)]).toEqual([['a', 'b', 'c'], MARKING]);
  });

  it.each(['touch', 'mouse'])('ends a %s slide under way: words crossed stay', (pointerType) => {
    const viewport = aViewport(1);
    const l = aLine();
    l.down('a', { pointerType });
    l.moveTo(middleOf('b'), { pointerType });
    viewport.zoomTo(1.5);
    l.moveTo(middleOf('d'), { pointerType });
    l.up({ pointerType });
    expect(l.crossed()).toEqual(['a', 'b']);
    expect(l.end).toHaveBeenCalledTimes(1);
  });

  it('a tap right after a slide that the zoom ended still marks', () => {
    const viewport = aViewport(1);
    const l = aLine();
    slideAcross(l);
    viewport.zoomTo(1.5);
    l.down('d');
    l.up();
    l.click('d');
    expect(l.tap).toHaveBeenCalledExactlyOnceWith('d');
  });

  it('a page that left the screen listens no more', () => {
    const viewport = aViewport(1);
    const stops = vi.spyOn(EventTarget.prototype, 'removeEventListener');
    const l = aLine();
    l.leave();
    expect(stops).toHaveBeenCalledWith('resize', expect.any(Function));
    viewport.zoomTo(2);
    stops.mockRestore();
  });

  it('a browser without a visual viewport slides as on a page that is not zoomed', () => {
    vi.stubGlobal('visualViewport', undefined);
    const l = aLine();
    slideAcross(l);
    expect([l.crossed(), looksOf(l)]).toEqual([['a', 'b', 'c'], MARKING]);
  });
});
