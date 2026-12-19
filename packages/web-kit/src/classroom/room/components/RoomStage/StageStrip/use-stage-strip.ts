import { useState } from 'react';

export function useStageStrip() {
  const [open, setOpen] = useState(true);
  return { open, toggle: () => setOpen(!open) };
}
