import { View } from 'react-native';
import { t, ScreenHeader } from '@ab/mobile-kit';
import { useFocusOnMount } from '@/ops/values/hooks/use-focus-on-mount';
import { labelOf } from '@/ops/values/lib/value-text';
import { DescriptionEditor } from '@/ops/values/sheet/DescriptionEditor';
import type { DescribingProps } from './Describing.types';

/** Screen-reader focus moves to the title so the mode change is announced. */
export function Describing({ valueKey, description, onDone, onCancel }: DescribingProps) {
  const titleRef = useFocusOnMount();
  return (
    <View style={{ gap: 12 }}>
      <ScreenHeader
        size="h2"
        title={t.mobileValues.description.title}
        subtitle={labelOf(valueKey)}
        titleRef={titleRef}
      />
      <DescriptionEditor
        valueKey={valueKey}
        initial={description.text ?? ''}
        edited={description.entry?.descriptionEdited === true}
        onDone={onDone}
        onCancel={onCancel}
      />
    </View>
  );
}
