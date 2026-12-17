import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { renderPortal } from '@ab/web-kit/portal/portal.render';
import { signed } from '@ab/web-kit/portal/recordings/recordings.fixtures';
import { mockCall } from '@ab/testing/mock-call';
import { RecordingPlayer } from './RecordingPlayer';
import { VoiceNotePlayer } from './VoiceNotePlayer';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const F = t.lessonFiles;

afterEach(() => {
  mockApi.reset('write');
  mockApi.reset('read');
});

describe('RecordingPlayer', () => {
  it('plays an audio recording from its signed link', async () => {
    mockApi.onWrite(() => signed('https://files.example/a.mp3'));
    renderPortal(
      <RecordingPlayer studentId="s1" recording={{ id: 'A', media: 'audio' }} code="AB-1" />,
    );
    const audio = await screen.findByLabelText(F.recording, { selector: 'audio' });
    expect(audio.getAttribute('src')).toBe('https://files.example/a.mp3');
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/portal/students/s1/recordings/A/url',
      body: undefined,
    });
  });

  it('plays a video recording with the student code over its picture', async () => {
    mockApi.onWrite(() => signed('https://files.example/v.mp4'));
    renderPortal(
      <RecordingPlayer studentId="s1" recording={{ id: 'V', media: 'video' }} code="AB-0777" />,
    );
    const video = await screen.findByLabelText(F.recording, { selector: 'video' });
    expect(video.getAttribute('src')).toBe('https://files.example/v.mp4');
    expect(screen.getAllByText('AB-0777').length).toBeGreaterThan(0);
  });

  it('shows the load error when the link cannot be minted', async () => {
    mockApi.onWrite(() => Promise.reject(new Error('recording_not_found')));
    renderPortal(
      <RecordingPlayer studentId="s1" recording={{ id: 'A', media: 'audio' }} code="AB-1" />,
    );
    expect(await screen.findByText(t.common.loadFailed)).toBeTruthy();
    expect(screen.queryByLabelText(F.recording, { selector: 'audio' })).toBeNull();
  });
});

describe('VoiceNotePlayer', () => {
  it('plays a teacher voice note in the audio player', async () => {
    mockApi.onWrite(() => signed('https://files.example/n.m4a'));
    renderPortal(<VoiceNotePlayer studentId="s1" id="f9" />);
    const audio = await screen.findByLabelText(F.kinds.voice_note, { selector: 'audio' });
    expect(audio.getAttribute('src')).toBe('https://files.example/n.m4a');
  });
});
