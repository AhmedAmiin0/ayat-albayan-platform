import { ESSENTIAL_OFF_TEXT } from '@ab/shared';
import { useRef, useState } from 'react';
import { t, type AppTextNode } from '@ab/mobile-kit';
import { useFocusOnOpen } from '@/ops/notif-rules/hooks/use-focus-on-open';
import type { EssentialOffSheetProps } from './EssentialOffSheet.types';

export function useEssentialOffSheet(props: EssentialOffSheetProps) {
  const { name, busy, error, onConfirm, onClose } = props;
  const [typed, setTyped] = useState('');
  const titleRef = useRef<AppTextNode>(null);
  useFocusOnOpen(titleRef);
  const r = t.mobileNotificationRules;
  return {
    r,
    busy,
    error,
    onClose,
    titleRef,
    title: r.essentialTitle.replace('{name}', name),
    typedLabel: r.typedLabel.replace('{word}', ESSENTIAL_OFF_TEXT),
    typed,
    setTyped,
    matches: typed.trim() === ESSENTIAL_OFF_TEXT,
    confirm: () => onConfirm(typed.trim()),
  };
}
