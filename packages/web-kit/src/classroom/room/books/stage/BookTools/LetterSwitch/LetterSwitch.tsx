import { Switch } from '@ab/web-kit/components/ui/toggle/Switch';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { LetterSwitchProps } from './LetterSwitch.types';
import { useLetterSwitch } from './use-letter-switch';

/** A typed book: «mark one letter», so a tap on a word opens its letters (docs/74 Phase 2). */
export function LetterSwitch(props: LetterSwitchProps) {
  const l = useLetterSwitch(props);
  return (
    <div className="grid gap-1">
      <div className="flex min-h-11 items-center justify-between gap-3 text-sm text-ink">
        <span aria-hidden="true">{t.bookRoom.typed.letters}</span>
        <Switch
          label={t.bookRoom.typed.letters}
          testId="typed-letters-switch"
          words={l.words}
          checked={l.on}
          onCheckedChange={l.set}
        />
      </div>
      <p className="text-2xs text-ink-3">{t.bookRoom.typed.lettersHint}</p>
    </div>
  );
}
