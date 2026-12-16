import type { PdfFile } from './pdf-files.types';
import { AR, esc, fill, ltr } from './pdf-text';

/** Both layouts' list style; the link keeps its page's colour so it needs neither palette. */
export const FILES_CSS = `.files{margin:0;padding-inline-start:20px;display:flex;flex-direction:column;gap:2px;
font-size:13px;line-height:1.6;break-inside:avoid}
.files a{color:inherit;font-weight:700;text-decoration:underline}
.files-hint{margin:0;font-size:12px;line-height:1.5;color:var(--ink3)}`;

const item = (f: PdfFile) => {
  const size = fill(esc(AR.reports.sizeMb), { n: ltr(f.mb) });
  const name = esc(fill(AR.reportPage.file, { n: f.n }));
  const kind = esc(AR.reports.fileKind[f.kind]);
  return `<li><a href="${esc(f.url)}">${name}</a> · ${kind} · ${size}</li>`;
};

/** The numbered links and the WhatsApp-code hint; empty without files. */
export function filesListHtml(files: readonly PdfFile[]): string {
  if (files.length === 0) return '';
  return [
    `<ul class="files">${files.map(item).join('')}</ul>`,
    `<p class="files-hint">${esc(AR.reports.pdf.filesHint)}</p>`,
  ].join('');
}
