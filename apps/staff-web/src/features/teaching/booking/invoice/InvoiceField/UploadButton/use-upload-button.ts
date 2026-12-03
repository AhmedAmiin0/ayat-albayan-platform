import { useId } from 'react';
import { buttonVariants, cn } from '@ab/web-kit';

const FOCUS =
  'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-(--lapis)';

export function useUploadButton(pending: boolean) {
  return {
    id: useId(),
    className: cn(
      buttonVariants({ variant: 'secondary', size: 'sm' }),
      FOCUS,
      pending && 'pointer-events-none opacity-50',
    ),
  };
}
