import { useState } from 'react';
import type { NoticesState } from './Notices.types';

export function useNotices(): NoticesState {
  const [open, setOpen] = useState(false);
  return { open, toggle: () => setOpen((v) => !v) };
}
