import { afterEach, describe, expect, it, vi } from 'vitest';
import { webMushafFont } from '@ab/web-kit/classroom/room/mushaf/mushaf-font.web.adapter';

afterEach(() => vi.unstubAllGlobals());

describe('web mushaf font', () => {
  it('loads the face and adds it to the document fonts', async () => {
    const loaded = { family: 'AB Mushaf' };
    const created: unknown[][] = [];
    const add = vi.fn();
    vi.stubGlobal(
      'FontFace',
      class {
        constructor(...args: unknown[]) {
          created.push(args);
        }
        load = async () => loaded;
      },
    );
    Object.defineProperty(document, 'fonts', { value: { add }, configurable: true });
    const ttf = '/mushaf/x/amiri-quran.ttf';
    await webMushafFont.load({ family: 'AB Mushaf', path: '/mushaf/x/amiri-quran.woff2', ttf });
    expect(created).toEqual([
      ['AB Mushaf', 'url(/mushaf/x/amiri-quran.woff2)', { display: 'block' }],
    ]);
    expect(add).toHaveBeenCalledWith(loaded);
  });
});
