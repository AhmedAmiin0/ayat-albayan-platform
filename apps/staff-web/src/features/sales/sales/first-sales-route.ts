import type { Permission } from '@ab/catalog';
import { SALES_NAV_ITEMS } from './SalesNav';

/** Where /sales lands when no nav page is open to the held role. */
export const SALES_FALLBACK = '/account';

const isContacts = (item: { to: string }): boolean => item.to.startsWith('/sales/contacts');

/** docs/77-crm-pipeline-plan «The screens»: no landing page picks the pipeline. */
const isPipeline = (item: { to: string }): boolean => item.to.startsWith('/sales/pipeline');

/** Nav order with contacts last (not found while its switch is off) and no pipeline. */
const LANDING_ORDER = [
  ...SALES_NAV_ITEMS.filter((item) => !isContacts(item) && !isPipeline(item)),
  ...SALES_NAV_ITEMS.filter(isContacts),
];

/**
 * /sales lands on the first nav page the user's permissions open (the chats for the default sales
 * role), so an edited role without inbox.read never lands on a 403.
 */
export function firstSalesRoute(can: (permission: Permission) => boolean): string {
  return LANDING_ORDER.find((item) => can(item.permission))?.to ?? SALES_FALLBACK;
}
