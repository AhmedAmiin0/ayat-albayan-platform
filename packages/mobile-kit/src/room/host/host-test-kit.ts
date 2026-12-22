// Test-only fake of useHostPanel's result: every power off and every action a spy.
import type { useHostPanel } from './use-host-panel';

type HostPanel = ReturnType<typeof useHostPanel>;

export function fakeHostPanel(over: Partial<HostPanel> = {}): HostPanel {
  return {
    people: [],
    kick: null,
    ending: false,
    busy: false,
    notice: null,
    canMute: () => false,
    canKick: () => false,
    canMuteAll: false,
    canEnd: false,
    reopen: null,
    mute: jest.fn(),
    muteAll: jest.fn(),
    askKick: jest.fn(),
    cancelKick: jest.fn(),
    confirmKick: jest.fn(),
    askEnd: jest.fn(),
    cancelEnd: jest.fn(),
    confirmEnd: jest.fn(),
    ...over,
  };
}
