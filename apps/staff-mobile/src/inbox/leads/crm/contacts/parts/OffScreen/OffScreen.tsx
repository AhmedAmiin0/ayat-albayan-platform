import { EmptyState, Screen, t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import type { OffScreenProps } from './OffScreen.types';

/** A CRM screen reached with the section off or its key missing: nothing of it shows. */
export function OffScreen({ title, onBack, message = t.crm.contacts.phone.off }: OffScreenProps) {
  return (
    <Screen>
      <BackHeader title={title} onBack={onBack} />
      <EmptyState title={message} />
    </Screen>
  );
}
