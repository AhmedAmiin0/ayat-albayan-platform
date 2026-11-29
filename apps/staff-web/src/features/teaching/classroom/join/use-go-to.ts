import { useEffect } from 'react';

/** Leaves for `path` as soon as it is known. */
export function useGoTo(path: string | undefined, go: (path: string) => void): void {
  useEffect(() => {
    if (path) go(path);
  }, [path, go]);
}
