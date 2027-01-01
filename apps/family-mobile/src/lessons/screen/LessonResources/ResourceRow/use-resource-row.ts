import { usePicture } from '@/ui';
import type { ResourceRowProps } from './ResourceRow.types';
import { rowOf } from './resource-row.helpers';

export function useResourceRow({ item }: ResourceRowProps) {
  const { picture, show, close } = usePicture();
  return { ...rowOf({ item }, show), picture, close };
}
