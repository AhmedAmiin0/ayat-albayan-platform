import type { MushafFontPort } from '@ab/client-core/mushaf';

/** The browser's FontFace API: the font is fetched once (immutable cache) and added to the page. */
export const webMushafFont: MushafFontPort = {
  load: async ({ family, path }) => {
    const face = new FontFace(family, `url(${path})`, { display: 'block' });
    document.fonts.add(await face.load());
  },
};
