import type { HTMLAttributes } from 'react';

export interface CardProps extends HTMLAttributes<HTMLElement> {
  /** Render the child element (an <li>, <article>, <Link>, <button>) with the card's look. */
  asChild?: boolean;
  /** The card is a link or a button: it sinks a little when pressed. */
  pressable?: boolean;
}
