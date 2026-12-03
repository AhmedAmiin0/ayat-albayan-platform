import { Pressable, View } from 'react-native';
import { AppText, PlayIcon, Spinner } from '@ab/mobile-kit';
import { DownloadLink } from '@/inbox/messages/copy-download/DownloadLink';
import { MediaNote, RetryLine } from '@/inbox/messages/photo/MediaNote';
import { VideoModal } from '@/inbox/messages/media/VideoModal';
import type { VideoTileProps } from './VideoTile.types';
import { useVideoTile } from './use-video-tile';

export function VideoTile(props: VideoTileProps) {
  const v = useVideoTile(props);
  if (v.ended) return <MediaNote text={v.ended} />;
  return (
    <View style={{ gap: 2 }}>
      <Pressable
        testID="video-tile"
        accessibilityRole="button"
        accessibilityLabel={v.playLabel}
        accessibilityState={{ busy: v.state.step === 'fetching' }}
        onPress={v.play}
        onLongPress={props.onLongPress}
        delayLongPress={350}
        style={v.tileStyle}
      >
        <View style={v.playStyle}>
          {v.state.step === 'fetching' ? (
            <Spinner color={v.color.onLapis} />
          ) : (
            <PlayIcon color={v.color.onLapis} size={28} />
          )}
        </View>
        <AppText style={v.kindStyle}>{props.kind}</AppText>
      </Pressable>
      {v.state.step === 'problem' ? <RetryLine onPress={v.play} /> : null}
      <DownloadLink message={props.message} phone={props.phone} />
      {v.file ? (
        <VideoModal
          id={props.message.id}
          url={v.file.url}
          kind={props.kind}
          onClose={v.close}
          onFail={v.failed}
        />
      ) : null}
    </View>
  );
}
