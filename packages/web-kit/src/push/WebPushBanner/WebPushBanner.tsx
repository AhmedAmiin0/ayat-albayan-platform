import { PushOffer } from './PushOffer';
import { useWebPushBanner } from './use-web-push-banner';

/**
 * After sign-in (R-NOT-01): browser push on this device in one tap, offered only while this
 * browser can subscribe and has not. «Later» hides it for this page load only, so the offer comes
 * back on the next visit until push is on.
 */
export function WebPushBanner() {
  const { shown, offer } = useWebPushBanner();
  if (!shown) return null;
  return <PushOffer {...offer} />;
}
