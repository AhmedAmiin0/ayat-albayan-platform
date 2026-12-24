// A scan-like PDF made in the API image for the book render bench (docs/74 «PDF to pages»): each
// page is one greyscale 300 dpi A4 JPEG of noise (ffmpeg), so the file is as heavy for poppler as
// a scanned book and no real book page is ever used.
// Usage: node scan-pdf.mjs <out.pdf> <pages> <targetMiB>
import { execFileSync } from 'node:child_process';
import { closeSync, openSync, readFileSync, rmSync, statSync, writeSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [out, pagesArg, mibArg] = process.argv.slice(2);
const pages = Number(pagesArg);
const perPage = (Number(mibArg) * 1024 * 1024) / pages;
const W = 2480;
const H = 3508;

function jpeg({ noise, q }, seed) {
  const file = join(tmpdir(), `scan-${seed}.jpg`);
  const source = `color=c=white:s=${W}x${H},format=gray,noise=alls=${noise}:allf=t:all_seed=${seed}`;
  execFileSync('ffmpeg', [
    '-v',
    'error',
    '-y',
    '-f',
    'lavfi',
    '-i',
    source,
    '-frames:v',
    '1',
    '-q:v',
    String(q),
    file,
  ]);
  const bytes = readFileSync(file);
  rmSync(file);
  return bytes;
}

/**
 * The two noise strengths around the target page size and the share of pages at the stronger,
 * so the file's total comes out at the target (a scan's pages vary in weight too).
 */
function tune() {
  let [lo, hi] = [1, 100];
  while (hi - lo > 1) {
    const mid = Math.floor((lo + hi) / 2);
    if (jpeg({ noise: mid, q: 6 }, 1).length < perPage) lo = mid;
    else hi = mid;
  }
  const [small, big] = [lo, hi].map((noise) => jpeg({ noise, q: 6 }, 1).length);
  const share = Math.min(1, Math.max(0, (perPage - small) / (big - small)));
  return { lo, hi, share };
}

const mix = tune();
const lookOf = (i) => ({ noise: (i * mix.share) % 1 < mix.share ? mix.hi : mix.lo, q: 6 });
const fd = openSync(out, 'w');
let at = 0;
const offsets = [];
const put = (data) => {
  const b = typeof data === 'string' ? Buffer.from(data, 'latin1') : data;
  writeSync(fd, b);
  at += b.length;
};
const obj = (n, body) => {
  offsets[n] = at;
  put(`${n} 0 obj\n`);
  for (const part of body) put(part);
  put('\nendobj\n');
};
put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
const kids = Array.from({ length: pages }, (_, i) => `${3 + i * 3} 0 R`).join(' ');
obj(1, ['<< /Type /Catalog /Pages 2 0 R >>']);
obj(2, [`<< /Type /Pages /Kids [${kids}] /Count ${pages} >>`]);
for (let i = 0; i < pages; i += 1) {
  const [page, img, content] = [3 + i * 3, 4 + i * 3, 5 + i * 3];
  const draw = `q 595 0 0 842 0 0 cm /Im Do Q`;
  obj(page, [
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /XObject ` +
      `<< /Im ${img} 0 R >> >> /Contents ${content} 0 R >>`,
  ]);
  const bytes = jpeg(lookOf(i), i + 2);
  obj(img, [
    `<< /Type /XObject /Subtype /Image /Width ${W} /Height ${H} /ColorSpace /DeviceGray ` +
      `/BitsPerComponent 8 /Filter /DCTDecode /Length ${bytes.length} >>\nstream\n`,
    bytes,
    '\nendstream',
  ]);
  obj(content, [`<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`]);
}
const count = 3 + pages * 3;
const xref = at;
put(`xref\n0 ${count}\n0000000000 65535 f \n`);
for (let n = 1; n < count; n += 1) put(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`);
put(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
closeSync(fd);
console.log(JSON.stringify({ out, pages, ...mix, bytes: statSync(out).size }));
