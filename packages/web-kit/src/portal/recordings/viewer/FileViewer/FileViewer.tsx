import type { Props } from './FileViewer.types';
import { useFileViewer } from './use-file-viewer';
import { ViewerDialog } from './ViewerDialog';

/** The link is minted when it opens. */
export function FileViewer({ studentId, files, openId, onClose }: Props) {
  const { viewer } = useFileViewer({ files, openId, onClose });
  if (!viewer.file) return null;
  return <ViewerDialog studentId={studentId} file={viewer.file} viewer={viewer} />;
}
