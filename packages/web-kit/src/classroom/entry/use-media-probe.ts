import { useEffect, useEffectEvent, useState } from 'react';
import type { MediaDevice, MediaFailure } from '@ab/web-kit/classroom/room/components/room-types';
import { mediaFault } from '@ab/web-kit/classroom/room/device-trouble';
import { canProbe, constraintsOf, inputsOf, type ProbeState } from './media-probe';

export interface ProbeInput {
  device: MediaDevice;
  /** Off: nothing is asked for and the device's light goes out. */
  enabled: boolean;
  deviceId: string | undefined;
  /** Bumped by retry to ask again. */
  attempt: number;
  /** The browser did not open it. */
  onFault?: ((failure: MediaFailure) => void) | undefined;
}

const OFF: ProbeState = { status: 'off' };
const STARTING: ProbeState = { status: 'starting' };

/** The opened stream with the device list; a failed listing frees the device before failing. */
async function withDevices(device: MediaDevice, stream: MediaStream): Promise<ProbeState> {
  try {
    const devices = inputsOf(device, await navigator.mediaDevices.enumerateDevices());
    const track = stream.getTracks()[0];
    return track ? { status: 'on', track, devices } : { status: 'missing' };
  } catch (error) {
    stream.getTracks().forEach((t) => t.stop());
    throw error;
  }
}

async function start(device: MediaDevice, deviceId: string | undefined): Promise<ProbeState> {
  if (!canProbe()) throw new DOMException('no mediaDevices', 'NotFoundError');
  const stream = await navigator.mediaDevices.getUserMedia(constraintsOf(device, deviceId));
  return withDevices(device, stream);
}

/**
 * One device of the check, live while it is on: its own getUserMedia stream (stopped when it is
 * switched off, changed or the check closes, so the room can open the device next). The answer
 * is kept with the request it answers, so a stale one never shows.
 */
export function useMediaProbe(input: ProbeInput): ProbeState {
  const { device, enabled, deviceId, attempt } = input;
  const key = `${device}|${deviceId ?? ''}|${attempt}`;
  const [answer, setAnswer] = useState<{ key: string; state: ProbeState } | null>(null);
  const faulted = useEffectEvent((error: unknown) => input.onFault?.({ device, error }));
  useEffect(() => {
    if (!enabled) return undefined;
    let live = true;
    let track: MediaStreamTrack | null = null;
    const answered = (state: ProbeState) => {
      track = state.status === 'on' ? state.track : null;
      if (live) setAnswer({ key, state });
      else track?.stop();
    };
    start(device, deviceId).then(answered, (error: unknown) => {
      if (live) faulted(error);
      answered({ status: mediaFault(error) });
    });
    return () => {
      live = false;
      track?.stop();
    };
  }, [key, device, enabled, deviceId]);
  const current = answer?.key === key ? answer.state : STARTING;
  return enabled ? current : OFF;
}
