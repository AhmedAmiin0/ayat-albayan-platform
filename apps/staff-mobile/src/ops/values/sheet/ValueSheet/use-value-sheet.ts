import { useState } from 'react';
import { useSheetDescription } from '@/ops/values/hooks/use-description-editor';
import { useValueSheet as useValueDraft } from '@/ops/values/hooks/use-value-sheet';
import type { ValueSheetProps } from './ValueSheet.types';

/** The value sheet's draft, its description and whether the description editor is open. */
export function useValueSheet(props: ValueSheetProps) {
  const { valueKey, saved, onSaved, onClose } = props;
  const sheet = useValueDraft({ valueKey, saved, onSaved, onClose });
  const description = useSheetDescription(valueKey);
  const [describing, setDescribing] = useState(false);
  // While the description editor is open, the back gesture and the scrim return to the value.
  const back = describing ? () => setDescribing(false) : sheet.requestClose;
  const described = (message: string) => {
    setDescribing(false);
    props.onDescribed?.(message);
  };
  return { sheet, description, describing, setDescribing, back, described };
}
