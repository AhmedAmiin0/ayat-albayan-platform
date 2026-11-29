import { Platform } from 'react-native';
import type { CapsuleLook, CapsuleSurface } from './capsule-surface.types';

const LIQUID_GLASS_IOS = 26;

// The glass brings its own edge, sheen and shadow: a fill or ring of ours would cloud it.
const LIQUID: CapsuleSurface = { liquid: true, backgroundColor: 'transparent', boxShadow: 'none' };

/** iOS 26 has the system's Liquid Glass; older iOS and Android keep the drawn fill. */
export const liquidGlassReady = (): boolean =>
  Platform.OS === 'ios' && Number.parseInt(Platform.Version, 10) >= LIQUID_GLASS_IOS;

/** The capsule's fill and edge (docs/29 §7); Reduce Transparency keeps the opaque fill. */
export function capsuleSurface({ opaque, color, glass }: CapsuleLook): CapsuleSurface {
  const kind = opaque ? 'opaque' : 'glass';
  const fill = { opaque: color.raised, glass: glass.fill }[kind];
  const ring = { opaque: color.rule, glass: glass.border }[kind];
  const drawn: CapsuleSurface = {
    liquid: false,
    backgroundColor: fill,
    // The 0.5pt edge as an inset ring: a border would take a point from the 54pt tabs.
    boxShadow: `${glass.shadow}, inset 0 0 0 0.5px ${ring}`,
  };
  return !opaque && liquidGlassReady() ? LIQUID : drawn;
}
