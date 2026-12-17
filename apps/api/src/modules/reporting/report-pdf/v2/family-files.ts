import { filesListHtml } from '@/modules/reporting/report-pdf/render/pdf-files-html';
import { AR, esc } from '@/modules/reporting/report-pdf/render/pdf-text';
import type { FamilyModel } from './family-model';

/** The teacher's files as a section of their own; empty without files. */
export function filesHtml(m: Pick<FamilyModel, 'files'>): string {
  const list = filesListHtml(m.files ?? []);
  return list ? `<section><h2>${esc(AR.reportPage.files)}</h2>${list}</section>` : '';
}
