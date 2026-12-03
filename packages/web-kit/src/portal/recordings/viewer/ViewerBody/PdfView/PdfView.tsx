import { fileTitle } from '@ab/web-kit/lesson-files/file-words';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Shown } from '@ab/web-kit/portal/recordings/viewer/ViewerBody/ViewerBody.types';

/** The browser's own reader, no PDF library; a phone can still open it in a new window. */
export function PdfView({ file, url }: Shown) {
  return (
    <iframe
      src={url}
      title={t.familyFiles.pdfFrame.replace('{title}', fileTitle(file))}
      className="h-[68dvh] w-full rounded-md border border-rule bg-sunk"
    />
  );
}
