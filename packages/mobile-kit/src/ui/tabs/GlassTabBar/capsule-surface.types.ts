import type { Glass, Palette } from '../../../theme';

export interface CapsuleLook {
  /** Reduce Transparency is on. */
  opaque: boolean;
  color: Palette;
  glass: Glass;
}

export interface CapsuleSurface {
  /** The system's Liquid Glass draws the fill (iOS 26 and later). */
  liquid: boolean;
  backgroundColor: string;
  boxShadow: string;
}
