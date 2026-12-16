import { InvalidLinkScreen } from '@ab/mobile-kit';
import { StaffLogin } from '@/core/auth';
import type { TeacherLinkGateProps } from './TeacherLinkGate.types';
import { useTeacherLinkGate } from './use-teacher-link-gate';

/**
 * A teacher link's screen (docs/72 Part 6). Signed out, the sign-in shows in its place, so the
 * link opens as soon as the gate moves: no stored return path and no redirect through /login
 * that could loop. Any other role has no teacher screen for it: it is told the link is another
 * account's and offered the browser or a sign-out.
 */
export function TeacherLinkGate({ url, children }: TeacherLinkGateProps) {
  const { gate, goHome, signOut } = useTeacherLinkGate();
  if (gate === 'out') return <StaffLogin />;
  if (gate !== 'teacher') {
    return (
      <InvalidLinkScreen url={url} onHome={goHome} reason="wrongAccount" onSignOut={signOut} />
    );
  }
  return children;
}
