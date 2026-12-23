import { Input, t } from '@ab/web-kit';
import type { CopiedLinkProps } from './CopiedLink.types';
import { focusAndSelect } from './copied-link.helpers';

/** The link shown under its copy button: «copied», or copy it by hand when the clipboard refused. */
export function CopiedLink({ link, windowNote }: CopiedLinkProps) {
  return (
    <div role="status" className="grid gap-1">
      <p className="text-xs text-ink-2">{link.copied ? t.classroom.copied : t.classroom.copyByHand}</p>
      <Input
        readOnly
        dir="ltr"
        value={link.url}
        aria-label={t.classroom.linkShown}
        ref={link.copied ? undefined : focusAndSelect}
        onFocus={(e) => e.currentTarget.select()}
        className="text-xs"
      />
      {windowNote && <p className="text-xs text-ink-3">{t.classroom.linkWindow}</p>}
    </div>
  );
}
