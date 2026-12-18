import { SNOOZE_PRESETS } from '@ab/client-core';
import { View } from 'react-native';
import { Button, Sheet, space, t } from '@ab/mobile-kit';
import { SNOOZE_WORDS } from '@/inbox/leads/crm/crm-words';
import type { SnoozeSheetProps } from './SnoozeSheet.types';

/** «تأجيل»: a preset length, never a typed time. */
export function SnoozeSheet({ open, onPick, onClose }: SnoozeSheetProps) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      testID="crm-snooze"
      label={t.crm.inbox.screen.snoozePick}
      title={t.crm.inbox.screen.snoozeFor}
    >
      <View style={{ gap: space[2], padding: space[4] }}>
        {SNOOZE_PRESETS.map((preset) => (
          <Button
            key={preset}
            label={SNOOZE_WORDS[preset]}
            variant="secondary"
            onPress={() => onPick(preset)}
          />
        ))}
      </View>
    </Sheet>
  );
}
