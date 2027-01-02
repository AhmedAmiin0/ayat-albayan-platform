import { registerPush, t } from '@ab/mobile-kit';

/** R-MOB-01, in the family's words: read at the call, so they follow the phone's language. */
export const registerFamilyPush = (): Promise<void> => registerPush(t.familyApp.push);
