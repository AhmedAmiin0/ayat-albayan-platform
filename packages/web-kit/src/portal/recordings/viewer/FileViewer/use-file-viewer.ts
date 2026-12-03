import { useViewer } from '@ab/web-kit/portal/recordings/viewer/use-viewer';
import type { Props } from './FileViewer.types';

export function useFileViewer({ files, openId, onClose }: Omit<Props, 'studentId'>) {
  const viewer = useViewer({ files, openId, onClose });
  return { viewer };
}
