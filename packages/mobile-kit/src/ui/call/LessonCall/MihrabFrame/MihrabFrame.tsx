import { callScreenSize } from '@ab/catalog';
import { View } from 'react-native';
import { ArchArt } from '../mihrab-icons';
import { CallAvatar } from './CallAvatar';
import { Lantern } from './Lantern';
import type { MihrabFrameProps } from './MihrabFrame.types';
import { RingPulse } from './RingPulse';

/**
 * The gold mihrab framing the caller: two ring pulses spreading from the avatar and the lantern
 * swinging from the arch's top. `fit` scales the whole frame from its top on a short screen.
 */
export function MihrabFrame({ c, still, letter, fit }: MihrabFrameProps) {
  const { arch, avatar, avatarTop } = callScreenSize;
  const avatarBox = {
    position: 'absolute',
    top: avatarTop,
    start: (arch.width - avatar) / 2,
    width: avatar,
    height: avatar,
  } as const;
  return (
    <View testID="mihrab-frame" style={{ width: arch.width, height: arch.height * fit }}>
      <View
        testID="mihrab-scale"
        style={{ ...arch, transform: [{ scale: fit }], transformOrigin: 'top' }}
      >
        <ArchArt c={c} />
        <Lantern c={c} still={still} />
        <View style={avatarBox}>
          <RingPulse n={1} color={c.pulse} still={still} />
          <RingPulse n={2} color={c.pulse} still={still} />
          <CallAvatar c={c} letter={letter} />
        </View>
      </View>
    </View>
  );
}
