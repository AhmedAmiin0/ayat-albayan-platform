import { View } from 'react-native';
import { t, type, useTheme, AppText, Avatar, PhoneIcon } from '@ab/mobile-kit';
import { CallerName } from '@/inbox/thread/calls/screen/CallerName';
import { AnswerButtons } from './AnswerButtons';
import type { IncomingCallProps } from './IncomingCall.types';
import { useIncomingCall } from './use-incoming-call';

/** docs/28 §3.2: every staff member who may answer sees it; the first accept takes the call. */
export function IncomingCall({ name, phone, onAccept, onDecline }: IncomingCallProps) {
  const { color } = useTheme();
  const padding = useIncomingCall();
  return (
    <View
      testID="incoming-call"
      accessibilityRole="alert"
      style={{
        flex: 1,
        backgroundColor: color.cover,
        alignItems: 'center',
        ...padding,
        paddingHorizontal: 16,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <PhoneIcon color={color.coverInk} size={16} />
        <AppText style={{ fontSize: type.size.sm, color: color.coverInk }}>
          {t.calls.status.incoming}
        </AppText>
      </View>
      <View style={{ alignItems: 'center', gap: 16, marginTop: '18%' }}>
        <Avatar name={name} id={phone} size="xl" decorative />
        <CallerName name={name} />
      </View>
      <AnswerButtons onAccept={onAccept} onDecline={onDecline} />
    </View>
  );
}
