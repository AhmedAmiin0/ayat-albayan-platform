import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  needsTrack,
  showTrack,
} from '@ab/web-kit/classroom/entry/CheckPreview/check-preview.helpers';

/** jsdom has no MediaStream: what the preview asks of one. */
class FakeStream {
  private readonly tracks: MediaStreamTrack[];
  constructor(tracks: MediaStreamTrack[]) {
    this.tracks = tracks;
  }
  getTracks() {
    return this.tracks;
  }
}
const camera = () => new EventTarget() as MediaStreamTrack;

afterEach(() => vi.unstubAllGlobals());

describe('the preview’s own picture', () => {
  it('shows a track once, and a new one in its place', () => {
    vi.stubGlobal('MediaStream', FakeStream);
    const video = document.createElement('video');
    const [front, back] = [camera(), camera()];
    showTrack(front)(video);
    expect(needsTrack(video, front)).toBe(false);
    const shown = video.srcObject;
    showTrack(front)(video);
    expect(video.srcObject).toBe(shown);
    showTrack(back)(video);
    expect(needsTrack(video, back)).toBe(false);
    expect(needsTrack(video, front)).toBe(true);
  });

  it('does nothing without an element, or in a browser without streams', () => {
    expect(() => showTrack(camera())(null)).not.toThrow();
    expect(needsTrack(document.createElement('video'), camera())).toBe(false);
  });
});
