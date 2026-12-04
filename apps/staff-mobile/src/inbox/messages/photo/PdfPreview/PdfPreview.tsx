import { Pressable, StyleSheet, View } from 'react-native';
import { shape, useTheme, PdfStrip } from '@ab/mobile-kit';
import { DownloadLink } from '@/inbox/messages/copy-download/DownloadLink';
import { MediaNote } from '@/inbox/messages/photo/MediaNote';
import { ThreadPdfViewer } from '@/inbox/messages/photo/ThreadPdfViewer';
import { PDF_CARD_WIDTH } from './pdf-card';
import { PdfCaption } from './PdfCaption';
import { PdfThumb } from './PdfThumb';
import type { PdfPreviewProps } from './PdfPreview.types';
import { usePdfPreview } from './use-pdf-preview';

/** Page 1 is asked once on screen (useSeen) so long threads never burst; a 4xx drops the card. */
export function PdfPreview(props: PdfPreviewProps) {
  const { color } = useTheme();
  const r = usePdfPreview(props);
  const { message: m, phone } = props;
  if (r.blocked) return r.blockedText ? <MediaNote text={r.blockedText} /> : <>{props.fallback}</>;
  return (
    <View style={{ gap: 2 }}>
      <Pressable
        testID={`pdf-${m.id}`}
        accessibilityRole="button"
        accessibilityLabel={r.label}
        accessibilityHint={r.note || undefined}
        accessibilityState={{ busy: r.waiting }}
        onPress={r.show}
        onLongPress={props.onLongPress}
        delayLongPress={350}
        style={{
          width: PDF_CARD_WIDTH,
          minHeight: shape.control.touch,
          overflow: 'hidden',
          borderRadius: shape.radius.md,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: color.rule,
          backgroundColor: color.sunk,
        }}
      >
        <PdfStrip waiting={r.waiting} note={r.note}>
          {r.uri ? (
            <PdfThumb
              id={m.id}
              uri={r.uri}
              version={r.version}
              height={r.thumbHeight}
              onLoad={r.onLoad}
              onError={r.onError}
            />
          ) : null}
        </PdfStrip>
        <PdfCaption name={r.name} meta={r.meta} metaStyle={r.small} />
      </Pressable>
      <DownloadLink message={m} phone={phone} />
      {r.viewerOpen && r.doc ? (
        <ThreadPdfViewer message={m} phone={phone} doc={r.doc} name={r.name} onClose={r.close} />
      ) : null}
    </View>
  );
}
