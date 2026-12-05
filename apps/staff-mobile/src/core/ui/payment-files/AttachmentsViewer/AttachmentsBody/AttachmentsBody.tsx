import { ActivityIndicator, View } from 'react-native';
import { t, type, useTheme, AppText } from '@ab/mobile-kit';
import { AttachmentItem } from '@/core/ui/payment-files/AttachmentItem';
import type { AttachmentsBodyProps } from './AttachmentsBody.types';
import { useAttachmentsBody } from './use-attachments-body';

export function AttachmentsBody(props: AttachmentsBodyProps) {
  const { color } = useTheme();
  const { files, rows } = useAttachmentsBody(props);
  if (!props.open) return null;
  if (files.isError) {
    return (
      <AppText
        accessibilityRole="alert"
        style={{ fontFamily: type.ui[500], fontSize: type.size.sm, color: color.bad }}
      >
        {t.mobileMoney.attachmentsFailed}
      </AppText>
    );
  }
  if (!files.data)
    return <ActivityIndicator accessibilityLabel={t.common.loading} color={color.lapis} />;
  if (rows.length === 0) {
    return (
      <AppText style={{ fontFamily: type.ui[400], fontSize: type.size.sm, color: color.ink3 }}>
        {t.payments.noAttachments}
      </AppText>
    );
  }
  return (
    <View style={{ gap: 12 }}>
      {rows.map((row) => (
        <AttachmentItem key={row.view.id} row={row} />
      ))}
    </View>
  );
}
