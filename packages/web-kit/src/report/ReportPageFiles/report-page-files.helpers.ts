import type { ReportPageView } from '@ab/shared';
import { buttonVariants } from '@ab/web-kit/components/ui/form/Button';

/** Focusing the linked file also scrolls the page to it. */
export const focusFile = (el: HTMLAnchorElement | null) => el?.focus();

/** The PDF named a file this page no longer has (removed since it was sent). */
export const isMissing = (view: ReportPageView, file?: string) =>
  file !== undefined && !view.attachments.some((a) => a.id === file);

/** Ringed, not filled: the PDF button is the section's one filled action (docs/07 §6). */
export const fileLinkClass = (linked: boolean) =>
  buttonVariants({
    variant: 'secondary',
    size: 'sm',
    className: linked ? 'ring-2 ring-primary' : undefined,
  });
