import { Slot } from '@radix-ui/react-slot';
import { cn } from '@ab/web-kit/lib/utils';
import type { ButtonProps } from './Button.types';
import { buttonVariants } from './button.helpers';

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
