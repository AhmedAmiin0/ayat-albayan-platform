import { View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { space } from '../../../../theme';
import { AppText } from '../../../primitives/AppText';
import { IconButton } from '../../../primitives/IconButton';
import { FilterPills } from '../../FilterPills';
import { PlayerIcon } from '../PlayerIcon';
import type { PlayerControlsProps } from './PlayerControls.types';
import { SPEEDS } from './player-speeds';
import { usePlayerControls } from './use-player-controls';

/** Back 10 s, play or pause, forward 10 s, and the speed pills as one radio group. */
export function PlayerControls(props: PlayerControlsProps) {
  const view = usePlayerControls(props);
  return (
    <View style={{ gap: space[3], alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[4] }}>
        <IconButton label={t.audioPlayer.back} onPress={() => props.player.skip(-1)}>
          <PlayerIcon name="back" color={view.ink} />
          <AppText style={view.ten}>10</AppText>
        </IconButton>
        <IconButton
          variant="filled"
          label={view.toggleLabel}
          onPress={props.player.toggle}
          testID="player-toggle"
        >
          <PlayerIcon name={view.playing ? 'pause' : 'play'} color={view.onLapis} />
        </IconButton>
        <IconButton label={t.audioPlayer.forward} onPress={() => props.player.skip(1)}>
          <PlayerIcon name="forward" color={view.ink} />
          <AppText style={view.ten}>10</AppText>
        </IconButton>
      </View>
      <FilterPills
        role="radiogroup"
        wrap
        accessibilityLabel={t.audioPlayer.speed}
        items={SPEEDS}
        value={view.speed}
        onChange={view.pickSpeed}
      />
    </View>
  );
}
