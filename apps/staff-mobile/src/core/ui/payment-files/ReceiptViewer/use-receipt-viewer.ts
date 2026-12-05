import { useState } from 'react';
import { t } from '@ab/mobile-kit';

export function useReceiptViewer() {
  const [open, setOpen] = useState(false);
  const label = open ? t.mobileMoney.hideReceipt : t.mobileMoney.viewReceipt;
  return { open, label, toggle: () => setOpen((v) => !v) };
}
