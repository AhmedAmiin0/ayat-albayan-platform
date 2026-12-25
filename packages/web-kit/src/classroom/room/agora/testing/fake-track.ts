import { vi } from 'vitest';
import { FakeEmitter } from './fake-emitter';

let made = 0;

/** A local or remote track of the SDK. */
export class FakeTrack extends FakeEmitter {
  /** Stands for the browser's own track. */
  media = { id: this.nextId() };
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

  getMediaStreamTrack = (): { id: string } => this.media;

  /** The browser gave it another track underneath: its picture must be attached again. */
  replaces(): void {
    this.media = { id: this.nextId() };
    this.emit('track-updated');
  }

  private nextId(): string {
    made += 1;
    return `media-${made}`;
  }
}
