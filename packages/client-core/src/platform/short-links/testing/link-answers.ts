import type { ShortLinkRules } from '@ab/shared';
import type { CallHandler } from '@ab/testing/mock-call';
import { currentServerNow } from '../../../core/clock';

export const RULES: ShortLinkRules = {
  defaultDays: 7,
  purgeDays: 30,
  hosts: ['meet.google.com'],
};

/** Reads: the rules from `rules`, every other path from `answer`. */
export const withRules =
  (answer: () => unknown, rules: () => unknown = () => RULES): CallHandler =>
  ({ path }) =>
    path === '/short-links/rules' ? rules() : answer();

const DAY = 86_400_000;

/** An instant that many days from now, as the API writes it. */
export const inDays = (days: number): string =>
  new Date(currentServerNow().getTime() + days * DAY).toISOString();
