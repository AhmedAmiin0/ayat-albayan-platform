// Draws generated pages with the committed font to PNGs, for a person to hold against the printed
// mushaf (docs/73 «Quran text»: render hard pages first). Not part of any build or test:
//   pnpm --filter @ab/mushaf-tools screens [out-dir]  (node with the tsx loader, for @ab/shared)
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { surahName } from '@ab/shared';
import { mushafPage } from '@ab/shared/mushaf';
import { z } from 'zod';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const PUBLIC = join(ROOT, 'apps/staff-web/public/mushaf');
const PAGES = [1, 2, 50, 255, 562, 604];
const OUT = process.argv[2] ?? fileURLToPath(new URL('out', import.meta.url));
// The e2e workspace owns the Playwright dependency; CI installs no global copy.
const { chromium } = createRequire(join(ROOT, 'e2e/package.json'))('@playwright/test');

const decodeJson = JSON.parse;
const pageFile = z.string().transform(decodeJson).pipe(mushafPage);

const DIGITS = '٠١٢٣٤٥٦٧٨٩';
const arabic = (n) => String(n).replace(/\d/g, (d) => DIGITS[Number(d)]);
const escape = (text) => text.replace(/[&<>]/g, (ch) => `&#${ch.charCodeAt(0)};`);

const STYLE = `
@font-face { font-family: Mushaf; src: url(data:font/woff2;base64,FONT) format('woff2'); }
body { margin: 0; background: #efe6d2; }
.page { width: 560px; margin: 24px auto; padding: 24px 36px; background: #fdf8ec;
  border: 4px double #b08d3c; font: 27px/2.15 Mushaf; color: #1d1a14; }
.text { text-align: justify; text-align-last: center; }
.surah { margin: 12px 0 4px; border: 2px solid #b08d3c; border-radius: 6px; text-align: center;
  font-size: 26px; background: #f5ecd6; }
.basmala { text-align: center; }
.end { color: #8a6a1f; white-space: nowrap; }
.foot { text-align: center; font: 14px sans-serif; color: #6b5b3e; margin-top: 8px; }`;

const BLOCKS = {
  surah: (b) => `<div class="surah">سُورَةُ ${surahName(b.s)}</div>`,
  basmala: (b) => `<div class="basmala">${escape(b.text)}</div>`,
  ayah: (b) =>
    `${b.w.map((w) => `<span class="w">${escape(w)}</span>`).join(' ')} ` +
    `<span class="end">\u06DD${arabic(b.a)}</span> `,
};

/** Consecutive ayahs share one justified paragraph; a title or basmala closes it. */
function body(page) {
  const parts = [];
  let run = [];
  for (const block of page.b) {
    if (block.t === 'ayah') run.push(BLOCKS.ayah(block));
    else {
      parts.push(run.length > 0 ? `<p class="text">${run.join('')}</p>` : '');
      run = [];
      parts.push(BLOCKS[block.t](block));
    }
  }
  parts.push(`<p class="text">${run.join('')}</p>`);
  return parts.join('');
}

function html(page, font) {
  return (
    `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">` +
    `<style>${STYLE.replace('FONT', font)}</style></head><body><div class="page">` +
    `${body(page)}<div class="foot">${arabic(page.p)}</div></div></body></html>`
  );
}

async function main() {
  const [set] = readdirSync(PUBLIC);
  const dir = join(PUBLIC, set);
  const font = readFileSync(join(dir, 'amiri-quran.woff2')).toString('base64');
  mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 640, height: 900 },
    deviceScaleFactor: 2,
  });
  for (const number of PAGES) {
    const data = pageFile.parse(readFileSync(join(dir, `${number}.json`), 'utf8'));
    await page.setContent(html(data, font));
    await page.evaluate('document.fonts.ready');
    writeFileSync(join(OUT, `page-${number}.png`), await page.screenshot({ fullPage: true }));
    process.stdout.write(`page ${number} → ${join(OUT, `page-${number}.png`)}\n`);
  }
  await browser.close();
}

await main();
