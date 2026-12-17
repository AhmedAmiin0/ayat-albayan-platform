// The shared mushaf page's files (/mushaf/<set>/<page>.json and the font) carry the text set's
// content hash in their path, so a file never changes under its URL. The production hosts serve
// them with this header (docs/73 «Data delivery»); the dev and preview servers do the same, so the
// e2e cache checks measure what users get. Vite's static server keeps a header already set.
export const MUSHAF_CACHE = 'public, max-age=31536000, immutable';

const isMushafFile = (url) => (url ?? '').startsWith('/mushaf/');

function cacheMushaf(req, res, next) {
  if (isMushafFile(req.url)) res.setHeader('Cache-Control', MUSHAF_CACHE);
  next();
}

/** The Vite plugin: the immutable cache header on /mushaf/* in `vite` and `vite preview`. */
export function mushafCache() {
  const use = (server) => void server.middlewares.use(cacheMushaf);
  return { name: 'ab:mushaf-cache', configureServer: use, configurePreviewServer: use };
}
