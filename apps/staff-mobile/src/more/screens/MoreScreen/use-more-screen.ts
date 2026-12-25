import { useState } from 'react';
import { signOutDevice, usePublicConfig, type Can } from '@ab/mobile-kit';
import { leaveLessonsOn } from '@/core/auth/leave-lessons-on';
import { contactsRowShown } from '@/more/sections/ContactsMoreRow';

export function useMoreScreen(can: Can = () => true) {
  const [leaving, setLeaving] = useState(false);
  const config = usePublicConfig();
  const contacts = contactsRowShown(config, can);
  const leaveLessons = leaveLessonsOn(config, can);
  const logout = () => {
    setLeaving(true);
    // On success the gate unmounts this screen; signOut failing locally still clears the session.
    void signOutDevice().finally(() => setLeaving(false));
  };
  return { can, leaving, logout, contacts, leaveLessons };
}
