import type { Href } from 'expo-router';
import { inTree, studentDetailsHref, type TreeBase } from '@/core/nav/tree-base';
import { threadHref } from '@/inbox/thread/hooks/thread-cache';

/** Every contacts screen sits under the tree's More: /more/contacts, /sales/more/contacts. */
const ROOT = '/more/contacts';

export const contactsHref = (base: TreeBase, rest = ''): Href => inTree(base, `${ROOT}${rest}`);

export const contactHref = (base: TreeBase, id: string): Href => contactsHref(base, `/${id}`);

/** Today's chat of a WhatsApp number in this tree. */
export const chatHref = (base: TreeBase, phone: string): Href => inTree(base, threadHref(phone));

export const studentHref = (base: TreeBase, id: string): Href => studentDetailsHref(base, id);

/** Today's lead page; only the admin tree has one on the phone. */
export const leadHref = (base: TreeBase, id: string): Href | null =>
  base === '' ? `/inbox/${id}` : null;
