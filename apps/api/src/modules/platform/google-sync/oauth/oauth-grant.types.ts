import type { GoogleOAuth } from '@/modules/platform/google-sync/google-client.port';

export type GrantTokens = Awaited<ReturnType<GoogleOAuth['exchange']>>;

export interface Grant {
  oauth: GoogleOAuth;
  code: string;
  userId: string;
}

export interface SavedGrant {
  refreshToken: string;
  email: string;
  scopes: string[];
  userId: string;
}

/**
 * The callback's outcome, shown by the web as a toast (?google=connected | ?google=error&reason=…).
 */
export type CallbackOutcome =
  | 'connected'
  | 'denied'
  | 'state'
  | 'exchange'
  | 'scopes'
  | 'not_configured'
  | 'account';
