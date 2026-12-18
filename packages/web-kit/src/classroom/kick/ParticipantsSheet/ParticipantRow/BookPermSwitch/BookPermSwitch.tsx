import { Switch } from '@ab/web-kit/components/ui/toggle/Switch';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { BookPermSwitchProps } from './BookPermSwitch.types';
import { useBookPermSwitch } from './use-book-perm-switch';

/** Only a leader turns the students' marking on the shared page on or off (docs/78 part 1). */
export function BookPermSwitch(props: BookPermSwitchProps) {
  const p = useBookPermSwitch(props);
  if (!p.leads) return null;
  return (
    <div className="flex min-h-11 w-full items-center justify-between gap-3 text-sm text-ink">
      <span aria-hidden="true" className="min-w-0">
        <span className="block">{t.bookRoom.perm}</span>
        {props.perm.group && <span className="text-xs text-ink-3">{t.bookRoom.permAll}</span>}
      </span>
      <Switch
        label={p.label}
        testId="book-perm-row"
        words={p.words}
        checked={p.on}
        onCheckedChange={p.set}
      />
    </div>
  );
}
