import { View } from 'react-native';
import { AppText, PdfBadge, type, useTheme } from '@ab/mobile-kit';
import { ContentText } from '@/core/ui/primitives/ContentText';
import type { PdfCaptionProps } from './PdfCaption.types';

export function PdfCaption({ name, meta, metaStyle }: PdfCaptionProps) {
  const { color } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8 }}>
      <PdfBadge />
      <View style={{ flex: 1, gap: 2 }}>
        <ContentText
          source={name}
          numberOfLines={2}
          style={{
            fontFamily: type.ui[600],
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: color.ink,
          }}
        >
          {name}
        </ContentText>
        <AppText numberOfLines={1} style={metaStyle}>
          {meta}
        </AppText>
      </View>
    </View>
  );
}
