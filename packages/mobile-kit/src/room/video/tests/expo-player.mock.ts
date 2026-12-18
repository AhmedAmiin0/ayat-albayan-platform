interface PlayerEvent {
  isPlaying: boolean;
  status: string;
}
type Listener = (event: PlayerEvent) => void;

/** A fake expo-video player: play, pause, a settable position, playingChange and statusChange. */
export function fakeExpoPlayer() {
  const on: Record<string, Set<Listener>> = { playingChange: new Set(), statusChange: new Set() };
  const tell = (name: string, event: PlayerEvent) => on[name]?.forEach((l) => l(event));
  const player = {
    playing: false,
    currentTime: 0,
    play: jest.fn(() => {
      player.playing = true;
      tell('playingChange', { isPlaying: true, status: 'readyToPlay' });
    }),
    pause: jest.fn(() => {
      player.playing = false;
      tell('playingChange', { isPlaying: false, status: 'readyToPlay' });
    }),
    addListener: (name: 'playingChange' | 'statusChange', l: Listener) => {
      on[name]?.add(l);
      return { remove: () => void on[name]?.delete(l) };
    },
    fail: () => tell('statusChange', { isPlaying: false, status: 'error' }),
  };
  return player;
}
