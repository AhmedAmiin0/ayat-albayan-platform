import type { AyahKey } from '@ab/shared';
import { useStore } from 'zustand';
import { mayApply } from '../model';
import type { MushafAyahView } from './mushaf-status.types';
import type { MushafStore } from './mushaf-store.types';

/** Is the page shared now (the room's stage switches on it). */
export function useMushafOpen(mushaf: MushafStore): boolean {
  return useStore(mushaf.state, (s) => s.open);
}

/** May this viewer point and shade now; one primitive, so each word can read it cheaply. */
export function useMushafCanPoint(mushaf: MushafStore): boolean {
  return useStore(mushaf.state, (s) => mayApply('point', mushaf.me.role, s));
}

/** One ayah's end mark: its shading and whether this viewer may change it. */
export function useMushafAyah(mushaf: MushafStore, ayah: AyahKey): MushafAyahView {
  const shaded = useStore(mushaf.state, (s) => s.shades[ayah] === true);
  const canShade = useStore(mushaf.state, (s) => mayApply('shade', mushaf.me.role, s));
  return { shaded, canShade };
}
