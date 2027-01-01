import { useBookLetters } from '@ab/client-core/books';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { LetterSwitchProps } from './LetterSwitch.types';

export function useLetterSwitch({ pen }: LetterSwitchProps) {
  return {
    on: useBookLetters(pen),
    words: { on: t.mushaf.perms.on, off: t.mushaf.perms.off },
    set: (on: boolean) => pen.setLetters(on),
  };
}
