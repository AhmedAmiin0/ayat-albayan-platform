import { Image, StyleSheet, View } from 'react-native';
import { palette, shape, useTheme } from '../../../../theme';
import { markedPageView } from './marked-page.helpers';
import type { MarkedPageProps } from './MarkedPage.types';
import { PageMarks } from './PageMarks';

/**
 * A lesson's marked book page as the teacher left it (docs/78 Part 1 «Later view»): the image at
 * its own proportions, the highlighter bands under the rings. The page stays light in dark mode,
 * and its marks keep their page spots in RTL and LTR alike.
 */
export function MarkedPage({ page }: MarkedPageProps) {
  const { color } = useTheme();
  const view = markedPageView(page);
  return (
    <View
      testID="marked-page"
      style={{
        width: '100%',
        aspectRatio: view.ratio,
        direction: 'ltr',
        overflow: 'hidden',
        borderRadius: shape.radius.md,
        borderWidth: shape.stroke.thin,
        borderColor: color.rule,
        backgroundColor: palette.light.page,
      }}
    >
      <Image
        testID="marked-page-image"
        source={{ uri: page.url }}
        resizeMode="contain"
        accessible
        accessibilityRole="image"
        accessibilityLabel={view.label}
        accessibilityIgnoresInvertColors
        style={StyleSheet.absoluteFill}
      />
      <PageMarks viewBox={view.viewBox} rings={view.rings} bands={view.bands} />
    </View>
  );
}
