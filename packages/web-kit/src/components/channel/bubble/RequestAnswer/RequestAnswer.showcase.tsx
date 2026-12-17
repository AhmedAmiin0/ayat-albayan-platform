import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { RequestAnswer } from './RequestAnswer';

const noop = () => undefined;

/**
 * At 360 px in RTL and LTR, light and dark: the two 44 px answers, and the same waiting while an
 * answer is on its way. The confirm and note steps open on press; nothing moves.
 */
export function RequestAnswerShowcase() {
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
          <RequestAnswer onAccept={noop} onDecline={noop} />
          <RequestAnswer onAccept={noop} onDecline={noop} pending />
        </section>
      ))}
    </div>
  );
}
