import type { ChangeEvent } from 'react';
import { buttonVariants } from '@ab/web-kit/components/ui/form/Button';
import { cn } from '@ab/web-kit/lib/utils';

/** A secondary button's look on the label, with its input's focus ring and disabled look. */
export const PICK_BUTTON = cn(
  buttonVariants({ variant: 'secondary', size: 'sm' }),
  'has-focus-visible:outline-2 has-focus-visible:outline-lapis',
  'has-disabled:cursor-not-allowed has-disabled:opacity-45',
);

/** Hands over the picked file (a cancelled pick: none), and empties the input for a re-pick. */
export function handOverPicked(e: ChangeEvent<HTMLInputElement>, onFile: (file: File) => void) {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (file) onFile(file);
}
