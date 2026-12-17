import { useClock } from '@ab/web-kit';
import { joinLine } from '@/features/join/join-line';
import type { Props } from './JoinNow.types';

/** The server sends `url` only while the window is open (rule 22: it decides, not this clock). */
export function useJoinNow({ target }: Props) {
  return { href: target.url, line: joinLine(target, useClock()) };
}
