// The book render bench (docs/74 «PDF to pages»): drives ayat-pdf over its socket the way the
// render job does, the old way (the PDF in every page call) or the new way (the PDF once, then
// pages by version), and a chat preview in the middle of the book to time its wait.
// Usage: node bench.mjs <socket> <book.pdf> <old|new> <pages> [chat.pdf]
import { createHash } from 'node:crypto';
import { readFileSync, statSync } from 'node:fs';
import { request } from 'node:http';

const [socketPath, bookPath, mode, pagesArg, chatPath] = process.argv.slice(2);
const pages = Number(pagesArg);
let peakRss = 0;
const sampler = setInterval(() => {
  peakRss = Math.max(peakRss, process.memoryUsage().rss);
}, 20);

function post(path, body = Buffer.alloc(0)) {
  return new Promise((resolve, reject) => {
    const req = request(
      {
        socketPath,
        path,
        method: 'POST',
        agent: false,
        headers: { 'content-type': 'application/pdf', 'content-length': body.length },
      },
      (res) => {
        const chunks = [];
        res.on('data', (c) => chunks.push(c));
        res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks) }));
      },
    );
    req.once('error', reject);
    req.end(body);
  });
}

/** The answer's text; the bench reads only the page count out of it. */
const text = (r) => {
  if (r.status !== 200) throw new Error(`status ${r.status}: ${r.body.toString().slice(0, 200)}`);
  return r.body.toString();
};
const pagesOf = (r) => Number(/"pages":(\d+)/.exec(text(r))?.[1] ?? 0);

/** A chat preview's two calls while the book renders: the page count and pages 1 to 5. */
async function chat(pdf) {
  const t0 = performance.now();
  pagesOf(await post('/pages', pdf));
  text(await post('/render?first=1&last=5', pdf));
  return Math.round(performance.now() - t0);
}

const WAYS = {
  old: (pdf) => ({
    open: async () => pagesOf(await post('/book-info', pdf)),
    page: async (p) => text(await post(`/book-page?page=${p}`, pdf)),
  }),
  new: (pdf) => {
    const v = createHash('sha256').update(pdf).digest('hex');
    const held = { pdf };
    return {
      open: async () => {
        const answer = await post(`/book-open?v=${v}`, held.pdf);
        held.pdf = Buffer.alloc(0);
        return pagesOf(answer);
      },
      page: async (p) => text(await post(`/book-at?page=${p}&v=${v}`)),
    };
  },
};

const t0 = performance.now();
// The new way lets go of the PDF once it is sent, as the render job does.
const way = WAYS[mode](readFileSync(bookPath));
const count = await way.open();
const chatPdf = chatPath ? readFileSync(chatPath) : null;
let firstMs = 0;
let chatMs = null;
let chatRun = null;
for (let p = 1; p <= Math.min(pages, count); p += 1) {
  if (chatPdf && p === Math.floor(pages / 2)) chatRun = chat(chatPdf).then((ms) => (chatMs = ms));
  await way.page(p);
  if (p === 1) firstMs = Math.round(performance.now() - t0);
}
await chatRun;
clearInterval(sampler);
console.log(
  JSON.stringify({
    mode,
    bytes: statSync(bookPath).size,
    pagesInFile: count,
    pagesRendered: Math.min(pages, count),
    firstPageMs: firstMs,
    totalMs: Math.round(performance.now() - t0),
    chatPreviewMs: chatMs,
    clientPeakRssMiB: Math.round(peakRss / 1048576),
  }),
);
