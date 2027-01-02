import { useState } from 'react';
import { signOutDevice, usePublicConfig, type Can } from '@ab/mobile-kit';
import { contactsRowShown } from '@/more/sections/ContactsMoreRow';
import { signOutAsk } from './sign-out-ask';

export function useMoreScreen(can: Can) {
  const [leaving, setLeaving] = useState(false);
  const contacts = contactsRowShown(usePublicConfig(), can);
  const signOut = () => {
    setLeaving(true);
    // On success the gate unmounts this screen; signOut failing locally still clears the session.
    void signOutDevice().finally(() => setLeaving(false));
  };
  return { leaving, logout: () => signOutAsk(signOut), contacts };
}
