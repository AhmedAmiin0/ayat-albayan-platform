import type { GlassStop } from '../../../theme';

export interface GlassGradientProps {
  /** Unique within its Svg root. */
  id: string;
  color: string;
  stops: readonly GlassStop[];
  radius?: number;
}
