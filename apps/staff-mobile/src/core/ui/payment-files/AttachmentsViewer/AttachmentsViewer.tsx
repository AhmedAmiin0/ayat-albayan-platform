import { View } from 'react-native';
import { Button } from '@ab/mobile-kit';
import { AttachmentsBody } from './AttachmentsBody';
import type { AttachmentsViewerProps } from './AttachmentsViewer.types';
import { useAttachmentsViewer } from './use-attachments-viewer';

/** Signed URLs are requested only once opened; older payments list their receipt first. */
export function AttachmentsViewer({ path, name }: AttachmentsViewerProps) {
  const v = useAttachmentsViewer();
  return (
    <View style={{ gap: 8 }}>
      <Button
        variant="secondary"
        label={v.label}
        accessibilityLabel={`${v.label} · ${name}`}
        onPress={v.toggle}
      />
      <AttachmentsBody path={path} open={v.open} />
    </View>
  );
}
