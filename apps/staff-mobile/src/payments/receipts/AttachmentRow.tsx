import { View } from 'react-native';
import { type, useTheme, AppText, Button, ContentText, NuqtaGlyph, space, t } from '@ab/mobile-kit';
import type { Receipt } from '@/core/lib/receipts/receipt';
import { ReceiptThumb } from '@/core/ui/form/ReceiptThumb';
import type { Attachment } from './attachments';

interface AttachmentRowProps {
  item: Attachment;
  /** 1-based. */
  n: number;
  text: { attachmentN: string };
  onRemove: () => void;
}

const isNamelessPdf = ({ mime, name }: Receipt) => mime === 'application/pdf' && !name;

export function AttachmentRow({ item, n, text, onRemove }: AttachmentRowProps) {
  const { color } = useTheme();
  const name = text.attachmentN.replace('{n}', String(n));
  const fileName = item.kind === 'file' ? item.receipt.name : undefined;
  // The lines beside the tile already say what it is, except a PDF that came without a name.
  const silent = item.kind === 'file' && !isNamelessPdf(item.receipt);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space[2] }}>
      {item.kind === 'file' ? (
        <View
          accessibilityElementsHidden={silent}
          importantForAccessibility={silent ? 'no-hide-descendants' : 'auto'}
        >
          <ReceiptThumb receipt={item.receipt} label={name} small />
        </View>
      ) : (
        <NuqtaGlyph shape="fill" color={color.ok} size={12} />
      )}
      <View testID="attachment-name" style={{ flex: 1.5 }}>
        <AppText style={{ fontFamily: type.ui[600], fontSize: type.size.sm, color: color.ink }}>
          {name}
        </AppText>
        {fileName ? (
          <ContentText
            source={fileName}
            numberOfLines={1}
            ellipsizeMode="middle"
            style={{ fontFamily: type.ui[400], fontSize: type.size.xs, color: color.ink2 }}
          >
            {fileName}
          </ContentText>
        ) : null}
      </View>
      <View testID="attachment-remove" style={{ flex: 1 }}>
        <Button
          variant="danger"
          label={t.common.delete}
          accessibilityLabel={`${t.common.delete} · ${name}`}
          onPress={onRemove}
        />
      </View>
    </View>
  );
}
