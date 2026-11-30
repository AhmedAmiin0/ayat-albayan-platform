import { stripeRoutes, type StripeFeature } from '@ab/shared';
import type { Call } from '../../core/http';

/** GET /stripe/feature on one api client; the answer is parsed strictly. */
export function stripeFeatureCall(call: Call): () => Promise<StripeFeature> {
  return () => call({ route: stripeRoutes.feature });
}
