import { SETTING_DEFAULTS } from '@ab/settings';
import type { ShortLinkRow, ShortLinkRules } from '@ab/shared';
import { ownerChoices, type LinkOwner } from './list';

const SEEDED: Pick<ShortLinkRules, 'defaultDays' | 'purgeDays'> = {
  defaultDays: SETTING_DEFAULTS.short_link_default_days,
  purgeDays: SETTING_DEFAULTS.short_link_purge_days,
};

/** The server's days; the settings' defaults until it answers, or when its api is older. */
export function linkRulesOf(answer: ShortLinkRules | undefined): typeof SEEDED {
  const { defaultDays, purgeDays } = answer ?? SEEDED;
  return { defaultDays, purgeDays };
}

/** The owner filter's people: everyone the server names, else the owners on the loaded rows. */
export const linkOwnersOf = (
  answer: ShortLinkRules | undefined,
  rows: readonly Pick<ShortLinkRow, 'createdBy'>[],
): LinkOwner[] => answer?.owners ?? ownerChoices(rows);
