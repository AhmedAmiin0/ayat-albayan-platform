import type { ChannelMediaGroup, ChannelMediaPage } from '@ab/shared';

/**
 * Every loaded page's groups as one list: a group a page cut (the same key on a later page) is
 * joined to its first part, in the order each key first appears.
 */
export function mediaGroups(pages: readonly ChannelMediaPage[] | undefined): ChannelMediaGroup[] {
  const groups = new Map<string, ChannelMediaGroup>();
  for (const group of (pages ?? []).flatMap((p) => p.groups)) {
    const first = groups.get(group.key);
    groups.set(group.key, first ? { ...first, items: [...first.items, ...group.items] } : group);
  }
  return [...groups.values()];
}
