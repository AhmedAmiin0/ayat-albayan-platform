import { useState } from 'react';
import { usePermissions } from '@/features/people/auth';
import type { LinkFamilyActionProps, LinkFamilyActionState } from './LinkFamilyAction.types';

export function useLinkFamilyAction({ onDone }: LinkFamilyActionProps): LinkFamilyActionState {
  const [linking, setLinking] = useState(false);
  const { can } = usePermissions();
  // The picker searches with GET /sales/registration-check: without that key it could only fail.
  const linkable = can('leads.link_family') && can('students.check_registration');
  const finish = (message: string) => {
    setLinking(false);
    onDone(message);
  };
  return { linkable, linking, setLinking, finish };
}
