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
