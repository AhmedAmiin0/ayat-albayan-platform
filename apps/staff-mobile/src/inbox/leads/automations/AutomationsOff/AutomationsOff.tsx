import { Notice, Screen, t } from '@ab/mobile-kit';
import { BackHeader } from '@/inbox/leads/crm/contacts/parts/BackHeader';
import type { AutomationsOffProps } from './AutomationsOff.types';

/** The automations section off (as if absent) or the key missing: the screen says which. */
export function AutomationsOff({ message, onBack }: AutomationsOffProps) {
  return (
    <Screen>
      <BackHeader title={t.crm.automations.title} onBack={onBack} />
      <Notice message={message} />
    </Screen>
  );
}
