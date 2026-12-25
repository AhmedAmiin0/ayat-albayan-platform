import { useState } from 'react';
import type { EditorHeadProps } from './EditorHead.types';
import { headState } from './head-state';

/** Switching on asks first (InlineConfirm); switching off goes at once. */
export function useEditorHead(props: EditorHeadProps) {
  const [asking, setAsking] = useState(false);
  return {
    detail: props.detail,
    writes: props.writes,
    onTest: props.onTest,
    ...headState(props),
    asking,
    onSwitch: (on: boolean) => (on ? setAsking(true) : props.writes.onSwitch(false)),
    confirmOn: () => {
      setAsking(false);
      props.writes.onSwitch(true);
    },
    cancel: () => setAsking(false),
  };
}
