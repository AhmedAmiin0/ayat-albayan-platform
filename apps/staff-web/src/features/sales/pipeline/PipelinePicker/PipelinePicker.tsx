import { t } from '@ab/web-kit';
import { OptionSelect } from '@/features/messaging/contacts';
import type { PipelinePickerProps } from './PipelinePicker.types';

/** The pipeline picker: the custom pipeline on screen; a long name never widens the header. */
export function PipelinePicker({ options, value, onChange }: PipelinePickerProps) {
  return (
    <OptionSelect
      label={t.crm.pipeline.picker.label}
      options={options}
      value={value}
      onChange={onChange}
    />
  );
}
