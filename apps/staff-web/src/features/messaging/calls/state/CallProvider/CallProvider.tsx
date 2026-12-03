import { createPortal } from 'react-dom';
import { Toast, t } from '@ab/web-kit';
import { CallOverlay } from '@/features/messaging/calls/screen/CallOverlay';
import { CallsContext } from '@/features/messaging/calls/state/call-context';
import type { CallProviderProps } from './CallProvider.types';
import { useCallProvider } from './use-call-provider';

/**
 * WhatsApp voice calls for a signed-in staff shell (docs/28 §5): the config, the realtime nudge,
 * this device's one call, the incoming ring on any page, the full-screen call and its bar.
 * Everything stays dormant (no poll, no subscription) while whatsapp_calls_enabled is off.
 */
export function CallProvider({ children, showsPhone = true, rtc }: CallProviderProps) {
  const { s, ui, on, audio, ask, onAsk, sent, setSent, setSilenced } = useCallProvider(rtc);
  const overlay = (
    <>
      <CallOverlay s={s} showsPhone={showsPhone} ask={ask} onAsk={onAsk} onSilence={setSilenced} />
      {sent && <Toast message={t.calls.permission.requestSent} onDismiss={() => setSent(false)} />}
      {s.notice && <Toast tone="error" message={s.notice} onDismiss={() => s.store.notify(null)} />}
      {/* The family's voice (the device's output; the web has no speaker switch). */}
      <audio ref={audio} autoPlay hidden>
        <track kind="captions" />
      </audio>
    </>
  );
  return (
    <CallsContext.Provider value={ui}>
      {children}
      {on && createPortal(overlay, document.body)}
    </CallsContext.Provider>
  );
}
