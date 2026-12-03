import { VideoView } from 'expo-video';
import { Modal, StatusBar, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t, palette, useA11yPref, Spinner, ViewerClose } from '@ab/mobile-kit';
import { useVideoPlayback } from './use-video-playback';

interface VideoModalProps {
  id: string;
  url: string;
  kind: string;
  onClose: () => void;
  /** The player could not load it: closed, and the bubble says so. */
  onFail: () => void;
}

/** Never inline: an inverted FlatList flips cells, which Android's SurfaceView ignores. */
export function VideoModal({ id, url, kind, onClose, onFail }: VideoModalProps) {
  const still = useA11yPref('reduceMotion');
  const { player, status } = useVideoPlayback(id, url, onFail);
  return (
    <Modal
      testID="video-viewer"
      visible
      animationType={still ? 'none' : 'fade'}
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <StatusBar barStyle="light-content" />
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: 'black' }}>
        <ViewerClose onClose={onClose} label={t.inbox.closeVideo} />
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <VideoView
            testID="video-player"
            accessibilityLabel={kind}
            player={player}
            nativeControls
            contentFit="contain"
            style={{ flex: 1 }}
          />
          {status === 'readyToPlay' ? null : (
            <View pointerEvents="none" style={{ position: 'absolute', alignSelf: 'center' }}>
              <Spinner color={palette.dark.ink} size={36} />
            </View>
          )}
        </View>
      </SafeAreaView>
    </Modal>
  );
}
