import { View } from 'react-native';
import { t, HangUpIcon, CallMicIcon, MicOffIcon, SpeakerIcon, RoundButton } from '@ab/mobile-kit';
import type { CallControlsProps } from './CallControls.types';

/** Mute, speaker and hang up, while the call has not ended. */
export function CallControls({ session, actions }: CallControlsProps) {
  return (
    <View
      style={{
        marginTop: 'auto',
        flexDirection: 'row',
        justifyContent: 'space-evenly',
        alignItems: 'flex-start',
      }}
    >
      <RoundButton
        label={t.calls.controls.mute}
        tone="plain"
        pressed={session.muted}
        onPress={actions.toggleMute}
        icon={(ink) => (session.muted ? <MicOffIcon color={ink} /> : <CallMicIcon color={ink} />)}
      />
      <RoundButton
        label={t.calls.controls.speaker}
        tone="plain"
        pressed={session.speaker}
        onPress={actions.toggleSpeaker}
        icon={(ink) => <SpeakerIcon color={ink} />}
      />
      <RoundButton
        label={t.calls.controls.end}
        tone="end"
        onPress={actions.hangup}
        icon={(ink) => <HangUpIcon color={ink} size={26} />}
      />
    </View>
  );
}
