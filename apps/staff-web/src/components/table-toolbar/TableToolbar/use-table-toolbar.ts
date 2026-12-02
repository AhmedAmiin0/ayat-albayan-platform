import { useRef, useState } from 'react';
import type { TableToolbarProps } from './TableToolbar.types';

const isBare = (p: TableToolbarProps) => !p.search && !p.fields && !p.end;

export function useTableToolbar(props: TableToolbarProps) {
  const [open, setOpen] = useState(false);
  // Focus target when a chip or clear all removes the chip row (WCAG 2.4.3).
  const filterButton = useRef<HTMLButtonElement>(null);
  // Clearing remounts the panel's search boxes, dropping a pending debounced keystroke.
  const [round, setRound] = useState(0);
  const count = props.chips.length;
  const clear = () => {
    props.onClearAll();
    setRound((n) => n + 1);
  };
  return {
    hidden: isBare(props),
    count,
    round,
    filterButton,
    clear,
    clearIfAny: count > 0 ? clear : undefined,
    panelOpen: open && Boolean(props.fields),
    searchBasis: props.compact ? 'basis-full' : 'basis-44',
    openPanel: () => setOpen(true),
    closePanel: () => setOpen(false),
    focusFilter: () => filterButton.current?.focus(),
  };
}
