type Listener = (event: { isPlaying: boolean }) => void;

/** A fake expo-video player: play, pause, a settable position and its playingChange event. */
export function fakeExpoPlayer() {
  const listeners = new Set<Listener>();
  const player = {
    playing: false,
    currentTime: 0,
    play: jest.fn(() => {
      player.playing = true;
      listeners.forEach((l) => l({ isPlaying: true }));
    }),
    pause: jest.fn(() => {
      player.playing = false;
      listeners.forEach((l) => l({ isPlaying: false }));
    }),
    addListener: (_name: 'playingChange', l: Listener) => {
      listeners.add(l);
      return { remove: () => void listeners.delete(l) };
    },
  };
  return player;
}
