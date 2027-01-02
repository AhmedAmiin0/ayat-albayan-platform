import type { TemplateKey, ThreadView } from '@ab/shared';

/** The message that carries a renewal's price and its payment address. */
const RENEWAL_LINK = 'academy_package_renewal_link_v1' satisfies TemplateKey;
/** The body the script relay stores for that template: its name, then its values. */
const RELAYED_LINK = `[${RENEWAL_LINK}]`;
/** /pay/<token> (stripe/links/link-ids.ts), on whatever host it was sent from. */
const PAY_ADDRESS = /\/pay\/[\w-]{32,64}/u;

const holdsPayment = (text: string): boolean =>
  text.startsWith(RELAYED_LINK) || PAY_ADDRESS.test(text);

/**
 * Teachers see no price and no payment address (R-TCH-03, docs/71 Part 2), whoever sent it: the
 * renewal by itself or an assistant by hand.
 */
export const visibleToTeacher = (row: {
  template_key: string | null;
  body: string | null;
}): boolean => row.template_key !== RENEWAL_LINK && !holdsPayment(row.body ?? '');

/** A chat's last line: a template keeps its name, which says neither, and loses its text. */
export const withoutPayment = (view: ThreadView): ThreadView =>
  visibleToTeacher({ template_key: view.last_template_key, body: view.last_body })
    ? view
    : { ...view, last_body: null };
