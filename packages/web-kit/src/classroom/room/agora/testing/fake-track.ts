import { vi } from 'vitest';
import { FakeEmitter } from './fake-emitter';

let made = 0;

/** A local or remote track of the SDK. */
export class FakeTrack extends FakeEmitter {
  /** Stands for the browser's own track. */
  media = this.newMedia();
  closed = false;
  setMuted = vi.fn((_muted: boolean) => Promise.resolve());
  setEnabled = vi.fn((_enabled: boolean) => Promise.resolve());
  play = vi.fn();

  kind: string;

  constructor(kind: string) {
    super();
    this.kind = kind;
  }

  close = (): void => {
    this.closed = true;
  };

  getMediaStreamTrack = () => this.media;

  /** Another track of the browser underneath: like the SDK, it says so and only then stores it. */
  replaces(): void {
    const next = this.newMedia();
    this.emit('track-updated', next);
    this.media = next;
  }

  private newMedia() {
    made += 1;
    return { id: `media-${made}`, stop: vi.fn() };
  }
}
