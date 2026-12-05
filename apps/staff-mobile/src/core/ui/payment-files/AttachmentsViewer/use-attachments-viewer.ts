import { useState } from 'react';
import { t } from '@ab/mobile-kit';

export function useAttachmentsViewer() {
  const [open, setOpen] = useState(false);
  const label = open ? t.mobileMoney.hideAttachments : t.payments.viewAttachments;
  return { open, label, toggle: () => setOpen((v) => !v) };
}
