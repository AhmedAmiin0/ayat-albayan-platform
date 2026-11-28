import { shortLinkGateCalls } from '@ab/client-core';
import { call } from '@ab/web-kit';

// The gate (docs/19) sends the session token so continue opens as the signed-in user.
export const gateCalls = shortLinkGateCalls(call);
