import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { nowPlaying } from '@ab/web-kit/lesson-files/use-now-playing';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { VoiceBubble } from './VoiceBubble';

const m = t.studentChannel.media;
const voice = {
  ...{ mime: 'audio/webm', size: 2048, name: 'voice.webm', duration_ms: 42_000 },
  url: 'https://files.example.org/voice.webm',
};
const audio = () => document.querySelector('audio');
const fire = (type: string) => act(() => void audio()?.dispatchEvent(new Event(type)));

afterEach(() => vi.restoreAllMocks());

describe('a chat voice note', () => {
  it('at rest: play, the note in an <audio>, the waveform at its length and the length', () => {
    render(<VoiceBubble id="v1" file={voice} />);
    expect(screen.getByRole('button', { name: m.play })).toBeTruthy();
    expect(audio()?.getAttribute('src')).toBe(voice.url);
    const slider = screen.getByRole('slider', { name: t.studentChannel.kinds.voice });
    expect(slider.getAttribute('aria-valuemax')).toBe('42');
    expect(screen.getByText('0:42')).toBeTruthy();
  });

  it('play starts the audio; while it plays the button reads pause', () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
    render(<VoiceBubble id="v1" file={voice} />);
    fireEvent.click(screen.getByRole('button', { name: m.play }));
    expect(play).toHaveBeenCalled();
    fire('play');
    expect(screen.getByRole('button', { name: m.pause })).toBeTruthy();
    fire('pause');
    expect(screen.getByRole('button', { name: m.play })).toBeTruthy();
    expect(nowPlaying.current()).toBeNull();
  });

  it('while it plays from the start, the clock reads 0:00 rather than its length', () => {
    render(<VoiceBubble id="v1" file={voice} />);
    fire('play');
    expect(screen.getByText('0:00')).toBeTruthy();
    expect(screen.queryByText('0:42')).toBeNull();
  });

  it('once moved, the clock shows where it is rather than its length', () => {
    render(<VoiceBubble id="v1" file={voice} />);
    const el = audio();
    if (el) Object.defineProperty(el, 'currentTime', { value: 7, configurable: true });
    fire('timeupdate');
    expect(screen.getByText('0:07')).toBeTruthy();
  });
});
