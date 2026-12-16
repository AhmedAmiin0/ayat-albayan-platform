import type { PriceListVersions } from '@ab/shared';

/** The list newest first, the current (first) version, and the one on screen. */
export function versionsView(data: PriceListVersions | undefined, picked: string | null) {
  const list = data?.versions ?? [];
  const current = list[0] ?? null;
  return { list, current, shown: list.find((v) => v.id === picked) ?? current };
}
