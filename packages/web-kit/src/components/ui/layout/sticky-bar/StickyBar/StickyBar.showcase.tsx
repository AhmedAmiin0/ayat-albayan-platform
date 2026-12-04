import { t } from '@ab/web-kit/lib/i18n/i18n';
import { Button } from '@ab/web-kit/components/ui/form/Button';
import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { StickyBar } from './StickyBar';

const noop = () => undefined;

/**
 * A staff bar (the lesson report's send and draft) and a family bar (a profile's save and
 * cancel), at 360 px in RTL and LTR, light and dark. The bar has no motion, so reduced motion
 * changes nothing; its buttons keep the kit's 44 px height.
 */
export function StickyBarShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((c) => (
        <section
          key={c.key}
          aria-label={c.key}
          dir={c.dir}
          data-theme={c.theme}
          className="grid max-w-90 gap-4 bg-page p-3"
        >
          <StickyBar label={t.reports.formTitle}>
            <div className="flex flex-wrap gap-3">
              <Button size="lg" onClick={noop}>
                {t.reports.v2.send}
              </Button>
              <Button size="lg" variant="secondary" onClick={noop}>
                {t.reports.v2.saveDraft}
              </Button>
            </div>
            <p className="text-xs text-ink-3">{t.reports.v2.sendHint}</p>
          </StickyBar>
          <StickyBar label={t.common.actions} surface="card">
            <div className="flex gap-2.5">
              <Button variant="ghost" onClick={noop}>
                {t.common.cancel}
              </Button>
              <Button onClick={noop}>{t.common.save}</Button>
            </div>
          </StickyBar>
        </section>
      ))}
    </div>
  );
}
