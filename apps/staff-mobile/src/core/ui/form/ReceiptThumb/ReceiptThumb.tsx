import { Image, View } from 'react-native';
import { AppText, PdfBadge, shape, type, useTheme } from '@ab/mobile-kit';
import { BOX, pdfLabel } from './receipt-thumb.helpers';
import type { ReceiptThumbProps } from './ReceiptThumb.types';

/** What was picked, before it goes up: the photo itself, or a tile with the PDF's name. */
export function ReceiptThumb({ receipt, label, small = false }: ReceiptThumbProps) {
  const { color } = useTheme();
  const name = receipt.name ?? label;
  const box = {
    ...BOX[small ? 'small' : 'large'],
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
        style={box}
      />
    );
  }
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={pdfLabel(name)}
      style={{ ...box, alignItems: 'center', justifyContent: 'center', gap: 8, padding: 4 }}
    >
      <PdfBadge large={!small} />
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
