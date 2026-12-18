import { t } from '../../../../../lib/i18n/i18n';
import { NativeWebView } from '../../../webview.adapter';
import type { YouTubePlayerProps } from './YouTubePlayer.types';
import { useYouTubePlayer } from './use-you-tube-player';

/** A YouTube video in the phone's web view: the same nocookie embed as the web room. */
export function YouTubePlayer(props: YouTubePlayerProps) {
  const p = useYouTubePlayer(props);
  if (!p.source) return null;
  return (
    <NativeWebView
      ref={p.view}
      testID="video-youtube"
      accessibilityLabel={t.classroom.video.stage}
      source={p.source}
      originWhitelist={['https://*', 'about:blank']}
      onMessage={p.onMessage}
      onShouldStartLoadWithRequest={p.stays}
      setSupportMultipleWindows={false}
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
}
