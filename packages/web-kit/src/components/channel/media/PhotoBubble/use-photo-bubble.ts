import { useState } from 'react';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { Props } from './PhotoBubble.types';

export function usePhotoBubble({ caption }: Pick<Props, 'caption'>) {
  const [open, setOpen] = useState(false);
  const name = caption || t.studentChannel.kinds.photo;
  return { open, setOpen, name };
}
