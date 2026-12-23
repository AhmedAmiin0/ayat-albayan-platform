import { ListRow, PhotoViewer } from '@ab/mobile-kit';
import type { ResourceRowProps } from './ResourceRow.types';
import { useResourceRow } from './use-resource-row';

export function ResourceRow({ item }: ResourceRowProps) {
  const { subtitle, onPress, hint, picture, close } = useResourceRow({ item });
  return (
    <>
      <ListRow title={item.title} subtitle={subtitle} onPress={onPress} accessibilityHint={hint} />
      {picture ? <PhotoViewer uri={picture.uri} label={picture.label} onClose={close} /> : null}
    </>
  );
}
