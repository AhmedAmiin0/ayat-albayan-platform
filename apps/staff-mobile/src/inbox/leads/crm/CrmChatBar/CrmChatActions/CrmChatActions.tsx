import { View } from 'react-native';
import { Button, space, t } from '@ab/mobile-kit';
import type { CrmChatActionsProps } from './CrmChatActions.types';

/** Claim, assign, snooze, close or reopen as the viewer may, and the contact's sheet. */
export function CrmChatActions({ may, onClaim, onClose, onReopen, onSheet }: CrmChatActionsProps) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space[2] }}>
      {may.claim ? <Button label={t.crm.inbox.actions.claim} onPress={onClaim} /> : null}
      {may.assign ? (
        <Button
          label={t.crm.inbox.actions.assignTitle}
          variant="secondary"
          onPress={() => onSheet('assign')}
        />
      ) : null}
      {may.snooze ? (
        <Button
          label={t.crm.inbox.actions.snooze}
          variant="secondary"
          onPress={() => onSheet('snooze')}
        />
      ) : null}
      {may.close ? (
        <Button label={t.crm.inbox.actions.close} variant="secondary" onPress={onClose} />
      ) : null}
      {may.reopen ? (
        <Button label={t.crm.inbox.actions.reopen} variant="secondary" onPress={onReopen} />
      ) : null}
      <Button
        label={t.crm.inbox.screen.contactTitle}
        variant="ghost"
        onPress={() => onSheet('contact')}
      />
    </View>
  );
}
