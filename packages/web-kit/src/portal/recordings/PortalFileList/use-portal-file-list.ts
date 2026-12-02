import { useState } from 'react';
import type { Props } from './PortalFileList.types';

export function usePortalFileList({ reportId, files }: Pick<Props, 'reportId' | 'files'>) {
  const [viewing, setViewing] = useState<string | null>(null);
  const count = files.length + (reportId ? 1 : 0);
  return { viewing, setViewing, count };
}
