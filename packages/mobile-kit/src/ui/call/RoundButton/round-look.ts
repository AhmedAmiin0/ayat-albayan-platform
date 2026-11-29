import { liquidGlassReady } from '../../surface/LiquidGlass';
import type { RoundTone } from './round-button.schemas';
import type { RoundLook, RoundLookInput } from './RoundButton.types';

type RoundKind = 'end' | 'accept' | 'on' | 'off';

/** End and accept are solid; a plain control is a ring on the cover that fills when switched on. */
export function roundLook({ tone, pressed, color, opaque }: RoundLookInput): RoundLook {
  const kinds: Record<RoundTone, RoundKind> = {
    plain: pressed ? 'on' : 'off',
    accept: 'accept',
    end: 'end',
  };
  const kind = kinds[tone];
  // The ring in coverInk keeps 3:1 non-text contrast on the cover, the glass included.
  const ring = { borderWidth: 1.5, borderColor: color.coverInk };
  const looks: Record<RoundKind, Omit<RoundLook, 'liquid'>> = {
    end: { fill: color.badSolid, ink: color.onBad, edge: {} },
    accept: { fill: color.lapisFill, ink: color.onLapis, edge: {} },
    on: { fill: color.coverInk, ink: color.cover, edge: ring },
    off: { fill: 'transparent', ink: color.coverInk, edge: ring },
  };
  return { ...looks[kind], liquid: kind === 'off' && !opaque && liquidGlassReady() };
}
