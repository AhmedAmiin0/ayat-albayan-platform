import { InvalidLinkScreen, OpeningLinkScreen, t } from '@ab/mobile-kit';
import { StaffLogin } from '@/core/auth';
import type { TeacherLinkGateProps } from './TeacherLinkGate.types';
import { useTeacherLinkGate } from './use-teacher-link-gate';

/**
 * A teacher link's screen (docs/72 Part 6). Signed out, the sign-in shows in its place, so the
 * link opens as soon as the gate moves: no stored return path and no redirect through /login
 * that could loop. Any other role has no teacher screen for it: the link's web page opens where
 * their own sign-in leads on (`staffPage`), else it is told the link is another account's and
 * offered the browser or a sign-out.
 */
export function TeacherLinkGate({ url, staffPage, children }: TeacherLinkGateProps) {
  const { gate, opening, goHome, signOut } = useTeacherLinkGate({ url, staffPage });
  if (gate === 'out') return <StaffLogin linkPage={url} />;
  if (opening) return <OpeningLinkScreen text={t.appLinks.openingLesson} onHome={goHome} />;
  if (gate !== 'teacher') {
    return (
      <InvalidLinkScreen url={url} onHome={goHome} reason="wrongAccount" onSignOut={signOut} />
    );
  }
  return children;
}
