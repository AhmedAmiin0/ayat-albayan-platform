import { callPhaseText } from '@ab/client-core';
import { View } from 'react-native';
import { t, type, useTheme, AppText, Avatar } from '@ab/mobile-kit';
import { CallerName } from '@/inbox/thread/calls/screen/CallerName';
import { CallControls } from './CallControls';
import type { CallScreenProps } from './CallScreen.types';
import { CallTopBar } from './CallTopBar';
import { useCallScreen } from './use-call-screen';

/** docs/28 §5: the phase is announced on change only; the ticking timer is not read out. */
export function CallScreen({ session, row, phase, actions }: CallScreenProps) {
  const { color } = useTheme();
  const { insets, status } = useCallScreen({ row, phase });
  return (
    <View
      testID="call-screen"
      style={{
        flex: 1,
        backgroundColor: color.cover,
        paddingTop: insets.top + 8,
        paddingBottom: insets.bottom + 32,
        paddingHorizontal: 16,
      }}
    >
      <CallTopBar onMinimise={actions.minimise} />
      <View style={{ alignItems: 'center', gap: 16, marginTop: '18%' }}>
        <Avatar name={session.name} id={session.phone} size="xl" decorative />
        <CallerName name={session.name} />
        <AppText
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
          style={{ fontSize: type.size.sm, color: color.coverInk, fontVariant: ['tabular-nums'] }}
        >
          {status}
        </AppText>
        <AppText
          accessibilityLiveRegion="polite"
          style={{ position: 'absolute', opacity: 0, width: 1, height: 1 }}
        >
          {callPhaseText(phase, t.calls)}
        </AppText>
      </View>
      {phase !== 'ended' ? <CallControls session={session} actions={actions} /> : null}
    </View>
  );
}
