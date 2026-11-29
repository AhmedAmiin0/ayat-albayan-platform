import { buttonVariants, Ltr, t } from '@ab/web-kit';
import type { JoinLinkProps } from './JoinLink.types';

export function JoinLink({ platform, link }: JoinLinkProps) {
  if (platform) return <span className="text-ink-2">{t.lessons.viaClassroom}</span>;
  if (!link) return <span className="text-ink-3">{t.lessons.noLink}</span>;
  // docs/07: the URL on its own one-line selectable row, then the full-width link button.
  return (
    <span className="grid gap-1.5">
      <Ltr className="block max-w-full truncate text-xs text-ink-3">
        {link.replace(/^https?:\/\//, '')}
      </Ltr>
      <a
        href={link}
        target="_blank"
        rel="noreferrer"
        className={buttonVariants({ variant: 'secondary' })}
      >
        {t.lessons.join}
      </a>
    </span>
  );
}
