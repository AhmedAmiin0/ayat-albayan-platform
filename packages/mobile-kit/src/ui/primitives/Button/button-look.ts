import type { ButtonVariant, Look, Palette } from './Button.types';

const LOOKS: Record<ButtonVariant, (color: Palette, pressed: boolean) => Look> = {
  primary: (color, pressed) => ({
    bg: pressed ? color.lapisHover : color.lapisFill,
    ink: color.onLapis,
    edge: 1,
    edgeColor: 'transparent',
  }),
  secondary: (color, pressed) => ({
    bg: pressed ? color.sunk : color.raised,
    ink: color.ink,
    edge: 1,
    edgeColor: color.ruleInput,
  }),
  danger: (color, pressed) => ({
    bg: pressed ? color.badSoft : color.raised,
    ink: color.bad,
    edge: 1,
    edgeColor: color.bad,
  }),
  ghost: (color, pressed) => ({
    bg: pressed ? color.lapisWash : 'transparent',
    ink: color.lapis,
    edge: 0,
    edgeColor: color.ruleInput,
  }),
};

export const buttonLook = (variant: ButtonVariant, color: Palette, pressed: boolean): Look =>
  LOOKS[variant](color, pressed);

/** Press feedback: a 2% shrink while held (a state, not an animation), never when off. */
export const pressScale = (pressed: boolean, off: boolean) => (pressed && !off ? 0.98 : 1);
