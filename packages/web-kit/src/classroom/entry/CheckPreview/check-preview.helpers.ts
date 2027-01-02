import { t } from '@ab/web-kit/lib/i18n/i18n';
import type { ProbeState } from '@ab/web-kit/classroom/entry/media-probe';

export const C = t.roomFlow.check;

/** The words on the dark box while there is no picture. */
export const NO_PICTURE: Readonly<Record<Exclude<ProbeState['status'], 'on'>, string>> = {
  starting: C.starting,
  off: t.mobileRoom.preview.camOff,
  denied: C.camDenied,
  busy: C.camBusy,
  missing: t.mobileRoom.preview.camOff,
};

/** The element still shows a stream of another track (or none), and the browser has MediaStream. */
export const needsTrack = (el: HTMLVideoElement, track: MediaStreamTrack): boolean =>
  typeof MediaStream === 'function' &&
  !(el.srcObject instanceof MediaStream && el.srcObject.getTracks().includes(track));

/** Shows one live camera track in the <video> (a ref callback: no effect needed). */
export const showTrack = (track: MediaStreamTrack) => (el: HTMLVideoElement | null) => {
  if (!el || !needsTrack(el, track)) return;
  el.srcObject = new MediaStream([track]);
};
