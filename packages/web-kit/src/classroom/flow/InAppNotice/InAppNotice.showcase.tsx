import { SHOWCASE_FRAMES } from '@ab/web-kit/components/ui/showcase-frames';
import { InAppNotice } from './InAppNotice';

const ANDROID_WHATSAPP =
  'Mozilla/5.0 (Linux; Android 14; SM-A546E Build/UP1A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.25.78';
const IOS_INSTAGRAM =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 345.0.0.0';
const HREF = 'https://app.ayatalbayan.com/classroom/96d2e9ca-1a2b-4c3d-8e4f-5a6b7c8d9e0f';

/**
 * At 360 px in RTL and LTR, light and dark: Android's in-app browser gets the Chrome button and
 * the copy, iOS's only the copy. Its 44 px buttons are its targets; under reduced motion it does not
 * drop in. The real notice is fixed to the top of the room; here each frame holds it in place.
 */
export function InAppNoticeShowcase() {
  return (
    <div className="grid gap-3 p-4">
      {SHOWCASE_FRAMES.map((f) => (
        <section
          key={f.key}
          aria-label={f.key}
          dir={f.dir}
          data-theme={f.theme}
          className="relative grid h-56 max-w-90 transform-gpu gap-2 bg-page p-3"
        >
          <InAppNotice ua={f.dir === 'rtl' ? ANDROID_WHATSAPP : IOS_INSTAGRAM} href={HREF} />
        </section>
      ))}
    </div>
  );
}
