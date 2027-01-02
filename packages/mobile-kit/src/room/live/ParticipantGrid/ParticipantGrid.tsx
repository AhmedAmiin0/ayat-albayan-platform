import { View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { AppText, Button } from '../../../ui';
import { type, useTheme } from '../../../theme';
import { ParticipantTile } from '../ParticipantTile';
import type { ParticipantGridProps } from './ParticipantGrid.types';
import { useParticipantGrid } from './use-participant-grid';

/**
 * docs/35 §3, docs/78 «Big view»: a tapped tile gets the whole grid until «Back», another tap
 * or the tile goes away.
 */
export function ParticipantGrid({ tiles, Video, actions }: ParticipantGridProps) {
  const { color } = useTheme();
  const { big, rows, gap, onLayout, waiting, ...grid } = useParticipantGrid({ tiles, actions });
  return (
    <View testID="room-grid" onLayout={onLayout} style={{ flex: 1, gap, paddingHorizontal: gap }}>
      {big ? (
        <Button variant="secondary" label={t.classroom.video.back} onPress={grid.back} />
      ) : null}
      {rows.map((row) => (
        <View
          key={row.key}
          testID="room-row"
          style={{ flex: row.flex, flexDirection: row.stacked ? 'column' : 'row', gap }}
        >
          {row.tiles.map((tile) => (
            <ParticipantTile key={tile.key} tile={tile} Video={Video} actions={grid.tileActions} />
          ))}
        </View>
      ))}
      {waiting ? (
        <AppText
          accessibilityLiveRegion="polite"
          style={{ textAlign: 'center', fontSize: type.size.sm, color: color.coverInk }}
        >
          {t.classroom.waiting}
        </AppText>
      ) : null}
    </View>
  );
}
