import type { Permission } from '@ab/catalog';
import { SALES_NAV_ITEMS } from './SalesNav';

/** Where /sales lands when no nav page is open to the held role. */
export const SALES_FALLBACK = '/account';

const SWITCHED = ['/sales/contacts', '/sales/pipeline'];

const isContacts = (item: { to: string }): boolean =>
  SWITCHED.some((prefix) => item.to.startsWith(prefix));

/** Nav order with the switched pages last: they answer «not found» while their switch is off. */
const LANDING_ORDER = [
  ...SALES_NAV_ITEMS.filter((item) => !isContacts(item)),
  ...SALES_NAV_ITEMS.filter(isContacts),
];

/**
 * /sales lands on the first nav page the user's permissions open (the chats for the default sales
 * role), so an edited role without inbox.read never lands on a 403.
 */
export function firstSalesRoute(can: (permission: Permission) => boolean): string {
  return LANDING_ORDER.find((item) => can(item.permission))?.to ?? SALES_FALLBACK;
}
