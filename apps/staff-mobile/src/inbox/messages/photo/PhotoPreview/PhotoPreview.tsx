import { View } from 'react-native';
import { PhotoViewer } from '@ab/mobile-kit';
import { DownloadLink } from '@/inbox/messages/copy-download/DownloadLink';
import { PhotoBlocked } from './PhotoBlocked';
import { PhotoThumb } from './PhotoThumb';
import type { PhotoPreviewProps } from './PhotoPreview.types';
import { usePhotoPreview } from './use-photo-preview';

/**
 * A photo inside the bubble, signed as the bubble renders: this supersedes W6's
 * «signed only on the tap» for photos only. The cached answer keeps a 410 from asking again on
 * every scroll back (threadFileQuery). An image that fails to load is re-signed once (an expired
 * URL), then says so with a retry.
 */
export function PhotoPreview(props: PhotoPreviewProps) {
  const r = usePhotoPreview(props);
  if (r.blocked) return <PhotoBlocked note={r.note} onRetry={r.retry} />;
  return (
    <View style={{ gap: 2 }}>
      <PhotoThumb
        id={props.message.id}
        box={props.box}
        uri={r.uri}
        version={r.version}
        busy={r.busy}
        label={r.label}
        onPress={r.show}
        onLongPress={props.onLongPress}
        onLoad={r.onLoad}
        onError={r.onError}
      />
      {props.box.download ? <DownloadLink message={props.message} phone={props.phone} /> : null}
      {r.viewerUri === null ? null : (
        <PhotoViewer
          uri={r.viewerUri}
          label={r.viewerLabel}
          footer={<DownloadLink message={props.message} phone={props.phone} />}
          onClose={r.close}
        />
      )}
    </View>
  );
}
