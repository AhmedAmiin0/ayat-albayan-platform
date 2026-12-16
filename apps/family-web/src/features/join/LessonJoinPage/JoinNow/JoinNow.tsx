import { Button, t } from '@ab/web-kit';
import type { Props } from './JoinNow.types';
import { useJoinNow } from './use-join-now';

/** A browser blocks a tab opened without a tap after the sign-in redirect: one button instead. */
export function JoinNow({ target }: Props) {
  const { href, line } = useJoinNow({ target });
  if (href) {
    return (
      <Button asChild size="lg" className="w-full sm:w-auto sm:justify-self-start">
        <a href={href} target="_blank" rel="noopener noreferrer">
          {t.portal.join}
        </a>
      </Button>
    );
  }
  return <p className="text-body text-pretty text-ink-2">{line}</p>;
}
