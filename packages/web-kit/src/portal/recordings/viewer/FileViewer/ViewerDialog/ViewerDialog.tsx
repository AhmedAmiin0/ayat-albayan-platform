import { Dialog } from '@ab/web-kit/components/ui/overlay/Dialog';
import { QueryState } from '@ab/web-kit/components/ui/display/query-state';
import { fileLine, fileTitle } from '@ab/web-kit/lesson-files/file-words';
import { ViewerActions } from '@ab/web-kit/portal/recordings/viewer/ViewerActions';
import { ViewerBody } from '@ab/web-kit/portal/recordings/viewer/ViewerBody';
import { ViewerPager } from '@ab/web-kit/portal/recordings/viewer/ViewerPager';
import type { Props } from './ViewerDialog.types';
import { useViewerDialog } from './use-viewer-dialog';

export function ViewerDialog({ studentId, file, viewer }: Props) {
  const { link, className, paged } = useViewerDialog({ studentId, file, viewer });
  return (
    <Dialog
      title={fileTitle(file)}
      description={fileLine(file)}
      onClose={viewer.close}
      layout="center"
      className={className}
      actions={<ViewerActions studentId={studentId} file={file} url={link.data?.url} />}
    >
      {/* A step to another file swaps the stage with a short fade, never a jump. */}
      <div key={file.id} className="grid animate-fade-in gap-3">
        <QueryState query={link} rows={2}>
          {(d) => <ViewerBody file={file} url={d.url} />}
        </QueryState>
        {paged && <ViewerPager page={viewer.page} onGo={viewer.go} />}
      </div>
    </Dialog>
  );
}
