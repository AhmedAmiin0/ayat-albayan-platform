import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { FilePickButton } from './FilePickButton';

const noop = () => undefined;

/**
 * In RTL and LTR, light and dark: ready and disabled (an upload on its way). A 44 px target on
 * phones, named by its label, with the focus ring of every control; no motion.
 */
export function FilePickButtonShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="flex max-w-90 flex-wrap gap-2 bg-raised p-3"
        >
          <FilePickButton label="إضافة ملف PDF" accept="application/pdf" onFile={noop} />
          <FilePickButton label="إضافة ملف PDF" accept="application/pdf" onFile={noop} disabled />
        </section>
      ))}
    </div>
  );
}
