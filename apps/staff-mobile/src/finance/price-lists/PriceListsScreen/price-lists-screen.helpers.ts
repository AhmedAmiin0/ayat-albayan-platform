import type { PriceListVersion } from '@ab/shared';

interface ListState {
  list: readonly PriceListVersion[];
  loaded: boolean;
  manage: boolean;
  drafting: boolean;
}

/** The current version is the newest; a new version can only be copied from one. */
export function listView({ list, loaded, manage, drafting }: ListState) {
  const current = list[0];
  const has = current !== undefined;
  return {
    list,
    empty: loaded && !has,
    form: drafting ? current : undefined,
    canStart: manage && !drafting && has,
  };
}
