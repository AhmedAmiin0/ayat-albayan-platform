import { buttonVariants } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { ReportPageFilesProps } from './ReportPageFiles.types';
import { fileLinkClass, focusFile, isMissing } from './report-page-files.helpers';

/**
 * The teacher's attachments, each opening through its signed URL, then the PDF (or its wait). The
 * file a PDF link names is marked and focused.
 */
export function ReportPageFiles({ view, file }: ReportPageFilesProps) {
  const s = t.reportPage;
  const missing = isMissing(view, file);
  return (
    <section className="grid gap-2" aria-label={s.files}>
      {view.attachments.length > 0 && (
        <h2 className="text-sm font-semibold text-ink-2">{s.files}</h2>
      )}
      {missing && (
        <p role="status" className="text-sm text-ink-2">
          {s.fileGone}
        </p>
      )}
      <ul className="flex flex-wrap gap-2">
        {view.attachments.map((f, i) => (
          <li key={f.id}>
            <a
              href={f.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-current={f.id === file || undefined}
              ref={f.id === file ? focusFile : undefined}
              className={fileLinkClass(f.id === file)}
            >
              {s.file.replace('{n}', String(i + 1))}
            </a>
          </li>
        ))}
      </ul>
      {view.pdf ? (
        <a
          href={view.pdf.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${buttonVariants()} justify-self-start`}
        >
          {s.downloadPdf}
        </a>
      ) : (
        <p className="text-sm text-ink-3">{s.pdfPending}</p>
      )}
    </section>
  );
}
