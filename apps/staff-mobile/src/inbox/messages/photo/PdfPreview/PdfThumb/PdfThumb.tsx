import { Image } from 'react-native';
import { PDF_CARD_WIDTH } from '@/inbox/messages/photo/PdfPreview/pdf-card';
import type { PdfThumbProps } from './PdfThumb.types';

export function PdfThumb({ id, uri, version, height, onLoad, onError }: PdfThumbProps) {
  return (
    <Image
      // A re-signed URL is a new image: mount it afresh so its own load or error is heard.
      key={version}
      testID={`pdf-thumb-${id}`}
      source={{ uri }}
      resizeMode="cover"
      // Android decodes the 1600 px page down to the card, not at full size.
      resizeMethod="resize"
      accessibilityIgnoresInvertColors
      onLoad={(e) => onLoad(e.nativeEvent.source, uri)}
      onError={onError}
      // Full width in the page's own shape: a landscape page is never cut at the sides.
      style={{ position: 'absolute', top: 0, width: PDF_CARD_WIDTH, height }}
    />
  );
}
