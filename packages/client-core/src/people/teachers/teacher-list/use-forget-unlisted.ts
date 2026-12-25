import { useEffect } from 'react';

interface Unlisted {
  id: string | undefined;
  /** Undefined until the list was read. */
  options: readonly { id: string }[] | undefined;
  forget: () => void;
}

/** Another child may leave the picked one out of the list: then nobody is picked. */
export function useForgetUnlisted({ id, options, forget }: Unlisted): void {
  const isGone = id !== undefined && options?.every((option) => option.id !== id) === true;
  useEffect(() => {
    if (isGone) forget();
  }, [isGone, forget]);
}
