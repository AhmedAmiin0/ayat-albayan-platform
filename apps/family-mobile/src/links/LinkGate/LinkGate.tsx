import { FamilySignInScreen } from '@/sign-in';
import type { LinkGateProps } from './LinkGate.types';
import { useLinkGate } from './use-link-gate';

/**
 * docs/72 Part 6: signed out, the app's own sign-in runs on the link's route itself, so signing in
 * shows the linked screen with nothing to remember and no redirect that could loop.
 */
export function LinkGate({ children }: LinkGateProps) {
  const { booting, signedOut } = useLinkGate();
  if (booting) return null;
  if (signedOut) return <FamilySignInScreen />;
  return children;
}
