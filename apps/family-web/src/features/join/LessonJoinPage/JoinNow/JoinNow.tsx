import { JoinLink } from '@ab/web-kit';
import type { Props } from './JoinNow.types';
import { useJoinNow } from './use-join-now';

/** A browser blocks a tab opened without a tap after the sign-in redirect: one button instead. */
export function JoinNow({ target, label }: Props) {
  const { href, line } = useJoinNow({ target });
  if (href) return <JoinLink href={href} label={label} />;
  return <p className="text-body text-pretty text-ink-2">{line}</p>;
}
