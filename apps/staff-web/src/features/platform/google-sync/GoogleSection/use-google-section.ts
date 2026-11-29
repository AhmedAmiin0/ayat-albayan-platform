import { useQuery } from '@tanstack/react-query';
import { googleStatusQuery } from '@/features/platform/google-sync/google-api';
import { useOauthReturn } from '@/features/platform/google-sync/connection/use-oauth-return';
import { googleTabs } from './google-tabs';

export function useGoogleSection() {
  const status = useQuery(googleStatusQuery);
  const oauth = useOauthReturn();
  return { status, oauth, tabs: googleTabs(status.data?.counts) };
}
