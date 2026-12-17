import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { LivePill } from './LivePill';

/**
 * In RTL and LTR, light and dark, beside a name as a chat list row holds it. Not a target (the row
 * is); no motion, so reduced motion changes nothing; the word is read, the dot is hidden.
 */
export function LivePillShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="flex max-w-90 items-center justify-between gap-2 bg-raised p-3"
        >
          <span className="font-semibold">سهيلة</span>
          <LivePill />
        </section>
      ))}
    </div>
  );
}
