import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { InlineConfirm } from './InlineConfirm';

const noop = () => undefined;
const ASK = t.studentChannel.cards.confirmAccept;
const REMOVE = t.teacherLessonPanel.resources.remove;

/**
 * At 360 px in RTL and LTR, light and dark: a plain confirm, a danger one and one waiting. Both
 * buttons are 44 px targets; nothing moves, so reduced motion changes nothing.
 */
export function InlineConfirmShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="grid max-w-90 gap-2 bg-raised p-3"
        >
          <InlineConfirm message={ASK} onConfirm={noop} onCancel={noop} />
          <InlineConfirm message={REMOVE} tone="danger" onConfirm={noop} onCancel={noop} />
          <InlineConfirm message={ASK} busy onConfirm={noop} onCancel={noop} />
        </section>
      ))}
    </div>
  );
}
