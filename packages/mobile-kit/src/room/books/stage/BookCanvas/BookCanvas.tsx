import { Image, View } from 'react-native';
import { t } from '../../../../lib/i18n/i18n';
import { AppText, Button } from '../../../../ui';
import { shape, space } from '../../../../theme';
import type { BookCanvasProps } from './BookCanvas.types';
import { PageLayer } from './PageLayer';
import { useBookCanvas } from './use-book-canvas';

/** The page image with its bands, rings and pointers on top; the page itself is always light. */
export function BookCanvas(props: BookCanvasProps) {
  const c = useBookCanvas(props);
  return (
    <View testID="book-canvas" onLayout={c.layout} style={{ width: '100%', gap: space[2] }}>
      {c.read.isPending ? <AppText style={c.note}>{t.bookRoom.loading}</AppText> : null}
      {c.read.isError ? <AppText style={c.note}>{t.bookRoom.failed}</AppText> : null}
      {c.read.isError ? (
        <Button variant="secondary" label={t.bookRoom.retry} onPress={c.retry} />
      ) : null}
      {c.page && c.box.w > 0 ? (
        <View
          testID="book-page"
          accessibilityRole="image"
          accessibilityLabel={`${c.alt}. ${c.label}`}
          onStartShouldSetResponder={() => c.canMark}
          onResponderGrant={c.grant}
          onResponderRelease={c.release}
          onResponderTerminationRequest={c.yields}
          onResponderTerminate={c.cancel}
          style={{
            width: c.box.w,
            height: c.box.h,
            borderRadius: shape.radius.md,
            overflow: 'hidden',
          }}
        >
          <Image
            testID="book-page-image"
            source={{ uri: c.page.url }}
            style={{ width: c.box.w, height: c.box.h, backgroundColor: c.paper }}
          />
          <PageLayer room={props.room} page={c.page} />
        </View>
      ) : null}
    </View>
  );
}
