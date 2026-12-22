import type { CrmContactPage } from '@ab/shared';

/** The listed contact that holds exactly this number, or null. */
export const contactIdOf = (page: CrmContactPage | undefined, phone: string): string | null =>
  page?.items.find((row) => row.phones.includes(phone))?.id ?? null;
