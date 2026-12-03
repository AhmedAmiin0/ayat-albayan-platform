import { clickToChatLink } from '@ab/core';
import { router } from 'expo-router';
import { Linking } from 'react-native';
import { t, Button } from '@ab/mobile-kit';
import { ButtonRow } from '@/core/ui/actions';
import { threadHref } from '@/inbox/thread/hooks/thread-cache';
import { booksTrial } from './lead-actions.helpers';
import type { LeadActionsProps } from './LeadActions.types';

/** Open the chat; book a trial (open leads only); open WhatsApp. */
export function LeadActions({ lead, title }: LeadActionsProps) {
  const { id, name, phone_e164: phone, status } = lead;
  return (
    <>
      <Button
        label={t.inbox.openThread.replace('{name}', title)}
        onPress={() => router.push(threadHref(phone))}
      />
      <ButtonRow>
        {booksTrial(status) ? (
          <Button
            variant="secondary"
            // Named, to stand apart from the trial status chip above, which only moves status.
            label={name ? t.booking.trialFor.replace('{name}', name) : t.booking.trialTitle}
            onPress={() => router.push({ pathname: '/inbox/book', params: { leadId: id } })}
          />
        ) : null}
        <Button
          variant="secondary"
          label={t.mobile.openWhatsapp}
          onPress={() => void Linking.openURL(clickToChatLink(phone))}
        />
      </ButtonRow>
    </>
  );
}
