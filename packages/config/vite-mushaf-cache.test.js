import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MUSHAF_CACHE, mushafCache } from './vite-mushaf-cache.js';

/** Runs the middleware on one request: the headers it set and whether it went on. */
function serve(hook, url) {
  let middleware = () => undefined;
  hook({ middlewares: { use: (fn) => (middleware = fn) } });
  const headers = new Map();
  let passed = false;
  middleware({ url }, { setHeader: (k, v) => headers.set(k, v) }, () => (passed = true));
  return { headers, passed };
}

test('the dev and the preview server cache the mushaf files a year, immutable', () => {
  const plugin = mushafCache();
  for (const hook of [plugin.configureServer, plugin.configurePreviewServer]) {
    const { headers, passed } = serve(hook, '/mushaf/abc123/1.json?x=1');
    assert.equal(headers.get('Cache-Control'), MUSHAF_CACHE);
    assert.equal(passed, true);
  }
  assert.equal(MUSHAF_CACHE, 'public, max-age=31536000, immutable');
});

test('every other path keeps the server default', () => {
  const plugin = mushafCache();
  for (const url of ['/', '/assets/app.js', '/mushafs/1.json', undefined]) {
    const { headers, passed } = serve(plugin.configureServer, url);
    assert.equal(headers.size, 0);
    assert.equal(passed, true);
  }
});
