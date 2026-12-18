import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { Button, Notice } from '../../../../ui';
import { space } from '../../../../theme';
import type { ShareNoticeProps } from './ShareNotice.types';

/** The teacher's answer to one's request, until closed. */
export function ShareNotice({ message, onDismiss }: ShareNoticeProps) {
  return (
    <View style={{ gap: space[1] }}>
      <Notice message={message} />
      <Button
        variant="ghost"
        label={t.common.close}
        accessibilityLabel={t.classroom.phoneShare.closeNotice}
        onPress={onDismiss}
      />
    </View>
  );
}
