import { Image, View } from 'react-native';
import { AppText, PdfBadge, shape, type, useTheme } from '@ab/mobile-kit';
import { BOX, pdfLabel, TILE } from './receipt-thumb.helpers';
import type { ReceiptThumbProps } from './ReceiptThumb.types';

/** What was picked, before it goes up: the photo itself, or a tile with the PDF's name. */
export function ReceiptThumb({ receipt, label, small = false }: ReceiptThumbProps) {
  const { color } = useTheme();
  const name = receipt.name ?? label;
  const size = small ? 'small' : 'large';
  const tile = TILE[size];
  const frame = {
    borderRadius: shape.radius.md,
    borderWidth: 1,
    borderColor: color.rule,
    backgroundColor: color.sunk,
  };
  if (receipt.mime !== 'application/pdf') {
    return (
      <Image
        testID="receipt-picture"
        source={{ uri: receipt.uri }}
        accessibilityLabel={label}
        accessibilityIgnoresInvertColors
        resizeMode="cover"
        style={{ ...BOX[size], ...frame }}
      />
    );
  }
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={pdfLabel(name)}
      style={{ ...tile.box, ...frame }}
    >
      <PdfBadge large={!small} maxFontSizeMultiplier={tile.signGrowth} />
      {small ? null : (
        <AppText
          numberOfLines={3}
          style={{
            fontFamily: type.ui[500],
            fontSize: type.size.sm,
            lineHeight: type.lineHeight(type.size.sm),
            color: color.ink2,
            textAlign: 'center',
          }}
        >
          {name}
        </AppText>
      )}
    </View>
  );
}
