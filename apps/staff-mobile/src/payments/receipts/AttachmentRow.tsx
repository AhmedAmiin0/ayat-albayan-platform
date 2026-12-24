import { View } from 'react-native';
import { type, useTheme, AppText, Button, NuqtaGlyph } from '@ab/mobile-kit';
import { ReceiptThumb } from '@/core/ui/form/ReceiptThumb';
import type { Attachment } from './attachments';

interface AttachmentRowProps {
  item: Attachment;
  /** 1-based. */
  n: number;
  text: { attachmentN: string; attachmentRemove: string };
  onRemove: () => void;
}

export function AttachmentRow({ item, n, text, onRemove }: AttachmentRowProps) {
  const { color } = useTheme();
  const name = text.attachmentN.replace('{n}', String(n));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      {item.kind === 'file' ? (
        <ReceiptThumb receipt={item.receipt} label={name} small />
      ) : (
        <NuqtaGlyph shape="fill" color={color.ok} size={12} />
      )}
      <AppText
        style={{ flex: 1, fontFamily: type.ui[600], fontSize: type.size.sm, color: color.ink }}
      >
        {name}
      </AppText>
      <View testID="attachment-remove" style={{ flex: 1 }}>
        <Button variant="danger" label={text.attachmentRemove} accessibilityLabel={`${text.attachmentRemove} · ${name}`} onPress={onRemove} />
      </View>
    </View>
  );
}
