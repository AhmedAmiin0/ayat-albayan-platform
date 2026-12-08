import type { ReportPageView } from '@ab/shared';
import { buttonVariants } from '@ab/web-kit/components/ui/form/Button';
import { t } from '@ab/web-kit/lib/i18n/i18n';

export interface ReportPageFilesProps {
  view: ReportPageView;
  /** `?file=`: the file a link in the report PDF points at. */
  file?: string;
}

/** jsdom and old browsers have no scrollIntoView; the mark still shows without the scroll. */
const scrollToFile = (el: HTMLAnchorElement | null) => el?.scrollIntoView?.({ block: 'center' });

const isMissing = (view: ReportPageView, file?: string) =>
  file !== undefined && !view.attachments.some((a) => a.id === file);

/**
 * The teacher's attachments, each opening through its signed URL, then the PDF (or its wait). The
 * file a PDF link names is ringed, not filled: the PDF button is the section's one filled action.
 */
export function ReportPageFiles({ view, file }: ReportPageFilesProps) {
  const s = t.reportPage;
  return (
    <section className="grid gap-2" aria-label={s.files}>
      {view.attachments.length > 0 && (
        <h2 className="text-sm font-semibold text-ink-2">{s.files}</h2>
      )}
      {isMissing(view, file) && (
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
              ref={f.id === file ? scrollToFile : undefined}
              className={buttonVariants({
                variant: 'secondary',
                size: 'sm',
                className: f.id === file ? 'ring-2 ring-primary' : undefined,
              })}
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
