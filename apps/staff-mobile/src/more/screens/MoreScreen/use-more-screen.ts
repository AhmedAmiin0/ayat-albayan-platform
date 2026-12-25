import { useState } from 'react';
import { signOutDevice, t, usePublicConfig, type Can } from '@ab/mobile-kit';
import { automationsRowShown } from '@/more/sections/AutomationsMoreRow';
import { contactsRowShown } from '@/more/sections/ContactsMoreRow';

export function useMoreScreen(can: Can) {
  const [leaving, setLeaving] = useState(false);
  const config = usePublicConfig();
  const contacts = contactsRowShown(config, can);
  const automations = automationsRowShown(config, can);
  const crmRows = [
    ...(contacts ? [{ title: t.crm.contacts.common.title, href: '/more/contacts' as const }] : []),
    ...(automations
      ? [{ title: t.crm.automations.title, href: '/more/automations' as const }]
      : []),
  ];
  const logout = () => {
    setLeaving(true);
    // On success the gate unmounts this screen; signOut failing locally still clears the session.
    void signOutDevice().finally(() => setLeaving(false));
  };
  return { leaving, logout, crmRows };
}
