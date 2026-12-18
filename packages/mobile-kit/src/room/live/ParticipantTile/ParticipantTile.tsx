import { Pressable, View } from 'react-native';
import { t } from '../../../lib/i18n/i18n';
import { Avatar } from '../../../ui';
import { shape, useTheme } from '../../../theme';
import { TileCaption } from '../TileCaption';
import { Corner } from './Corner';
import type { ParticipantTileProps } from './ParticipantTile.types';
import { tileLabel, tileName } from './participant-tile.helpers';

/**
 * One tile: the video (or the initials while the camera is off), its caption, a speaking edge. A
 * shared screen fits whole (never cropped), a camera fills its tile.
 */
export function ParticipantTile({ tile, Video, actions }: ParticipantTileProps) {
  const { color } = useTheme();
  const name = tileName(tile);
  const muted = !tile.micOn && !tile.screen;
  const mirror = tile.local && !tile.screen && actions.front;
  const big = actions.zoomed === tile.key;
  return (
    <View
      testID={`room-tile-${tile.key}`}
      style={{
        flex: 1,
        borderRadius: shape.radius.lg,
        overflow: 'hidden',
        backgroundColor: color.leatherDeep,
        borderWidth: 3,
        borderColor: tile.speaking ? color.gold : 'transparent',
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={tileLabel(tile, name)}
        accessibilityHint={
          big ? t.classroom.video.back : t.classroom.video.enlarge.replace('{name}', name)
        }
        accessibilityState={{ selected: big }}
        onPress={() => actions.zoom(tile.key)}
        style={{ flex: 1 }}
      >
        {tile.video ? (
          <Video video={tile.video} mirror={mirror} fit={tile.screen ? 'contain' : 'cover'} />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
            <Avatar name={tile.name} size="lg" decorative />
          </View>
        )}
        <TileCaption name={name} muted={muted} />
      </Pressable>
      <Corner tile={tile} actions={actions} />
    </View>
  );
}
