import { appPathOf } from '@/links';

/** Android hands expo-router the whole https App Link; only the family's own rows are rewritten. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  return appPathOf(path) ?? path;
}
