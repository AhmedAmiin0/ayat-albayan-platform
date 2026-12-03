import { useState } from 'react';

export function useHistoryToggle() {
  const [open, setOpen] = useState(false);
  return { open, toggle: () => setOpen((v) => !v) };
}
