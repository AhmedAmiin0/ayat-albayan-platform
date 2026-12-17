import { Slot } from '@radix-ui/react-slot';
import { cn } from '@ab/web-kit/lib/utils';
import { cardClass, pressableClass } from './card.helpers';
import type { CardProps } from './Card.types';

export function Card({ asChild = false, pressable = false, className, ...props }: CardProps) {
  const Comp = asChild ? Slot : 'div';
  return <Comp className={cn(cardClass, pressable && pressableClass, className)} {...props} />;
}
