import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { GrowingField } from './GrowingField';

const C = t.inbox.composer;
const LONG = Array.from({ length: 6 }, () => t.inbox.reply.action + ' ' + C.placeholder).join('\n');
const BOX = 'rounded-lg border border-rule-input bg-raised focus-within:border-lapis';

/**
 * The composer's growing field at 360 px in RTL and LTR, light and dark: empty with its hint, six
 * lines tall with no inner scrollbar, invalid and disabled. Nothing animates, so reduced motion
 * needs no variant; one line is the 44 px target and the label is the box's accessible name.
 */
export function GrowingFieldShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-2 bg-card p-3"
        >
          <div className={BOX}>
            <GrowingField label={C.messageLabel} placeholder={C.placeholder} />
          </div>
          <div className={BOX}>
            <GrowingField label={C.messageLabel} defaultValue={LONG} />
          </div>
          <div className={BOX}>
            <GrowingField label={C.messageLabel} defaultValue={C.tooLong} aria-invalid />
          </div>
          <div className={BOX}>
            <GrowingField label={C.messageLabel} placeholder={C.placeholder} disabled />
          </div>
        </section>
      ))}
    </div>
  );
}
