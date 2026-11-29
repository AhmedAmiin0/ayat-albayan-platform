import type {
  GoogleClientFactory,
  GoogleOAuth,
} from '@/modules/platform/google-sync/google-client.port';
import { FakeGoogle } from './google-client.fake';

/** One FakeGoogle for every token (tests read `google`), and a fake OAuth. */
export function fakeFactory(
  google = new FakeGoogle(),
  oauth: GoogleOAuth | null = null,
): GoogleClientFactory & { google: FakeGoogle } {
  return { google, client: () => google, oauth: () => oauth };
}
