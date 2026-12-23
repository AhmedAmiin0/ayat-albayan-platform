import type { StudentLink } from './copied-link.helpers';

export interface CopiedLinkProps {
  link: StudentLink;
  /** The line on when the link opens, under the field. */
  windowNote?: boolean;
}
