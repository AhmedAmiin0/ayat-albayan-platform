import { useState } from 'react';
import { signOutDevice, usePublicConfig, type Can } from '@ab/mobile-kit';
import { crmRows } from './crm-rows';

export function useMoreScreen(can: Can, admin: boolean) {
  const [leaving, setLeaving] = useState(false);
  const crm = crmRows(usePublicConfig(), { can, admin });
  const logout = () => {
    setLeaving(true);
    // On success the gate unmounts this screen; signOut failing locally still clears the session.
    void signOutDevice().finally(() => setLeaving(false));
  };
  return { leaving, logout, crm };
}
