import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { SETTINGS } from '@/test/settings-fixture';
import type { SaveEnd } from '@/features/platform/settings/values/hooks/use-row-saves';
import type { ControllerState } from '@/features/platform/settings/values/hooks/use-values-controller/controller-parts.types';
import {
  commitWith,
  saveFormWith,
} from '@/features/platform/settings/values/hooks/use-values-controller/values-commit';

const v = t.settingsValues;
const KEY = 'upload_max_mb';

const fakeState = (): ControllerState => ({
  pending: null,
  setPending: vi.fn(),
  note: null,
  setNote: vi.fn(),
  history: {},
  setHistory: vi.fn(),
  said: '',
  setSaid: vi.fn(),
});

const fakeDrafts = () => ({
  form: vi.fn(),
  dirty: vi.fn(() => false),
  edit: vi.fn(),
  put: vi.fn(),
  discard: vi.fn(),
  dirtyKeys: vi.fn(() => []),
});

function setup(end: SaveEnd) {
  const state = fakeState();
  const raw = fakeDrafts();
  const saves = {
    status: vi.fn(),
    run: vi.fn(async () => end),
    clearFailed: vi.fn(),
    clear: vi.fn(),
  };
  const commit = commitWith({ settings: SETTINGS, saves, raw, state });
  return { state, raw, saves, commit };
}

describe('commitWith', () => {
  it('a saved row drops its edit, records the history and the undo note, and says so', async () => {
    const { state, raw, commit } = setup('saved');
    await commit(KEY, { value: 5 });
    expect(raw.discard).toHaveBeenCalledWith(KEY);
    expect(state.setHistory).toHaveBeenCalledOnce();
    expect(state.setNote).toHaveBeenCalledWith(expect.objectContaining({ key: KEY }));
    expect(state.setSaid).toHaveBeenCalledWith(
      expect.stringContaining(v.savedNamed.split('{')[0] ?? ''),
    );
  });

  it('a failed save keeps the edit and says which row failed', async () => {
    const { state, raw, commit } = setup('failed');
    await commit(KEY, { value: 5 });
    expect(raw.discard).not.toHaveBeenCalled();
    expect(state.setNote).not.toHaveBeenCalled();
    expect(state.setSaid).toHaveBeenCalledOnce();
  });

  it('a save the server wants typed asks for the typed confirmation with the same version', async () => {
    const { state, commit } = setup('confirm');
    await commit(KEY, { value: 5, version: 3 });
    expect(state.setPending).toHaveBeenCalledWith({
      key: KEY,
      kind: 'typed',
      value: 5,
      version: 3,
    });
  });

  it('a moved key drops the edit and announces the move, with no undo note', async () => {
    const { state, raw, commit } = setup('moved');
    await commit(KEY, { value: 5 });
    expect(raw.discard).toHaveBeenCalledWith(KEY);
    expect(state.setSaid).toHaveBeenCalledWith(v.moved);
    expect(state.setNote).not.toHaveBeenCalled();
  });

  it('a conflict changes nothing here (the conflict row announces itself)', async () => {
    const { state, raw, commit } = setup('conflict');
    await commit(KEY, { value: 5 });
    expect(raw.discard).not.toHaveBeenCalled();
    expect(state.setSaid).not.toHaveBeenCalled();
  });
});

describe('saveFormWith', () => {
  it('without settings.write nothing is checked or saved', () => {
    const state = fakeState();
    const commit = vi.fn();
    saveFormWith({ settings: SETTINGS, canWrite: false, state, commit })(KEY, {});
    expect(commit).not.toHaveBeenCalled();
    expect(state.setSaid).not.toHaveBeenCalled();
  });

  it('a module-owned key is never saved from the values page', () => {
    const state = fakeState();
    const commit = vi.fn();
    saveFormWith({ settings: SETTINGS, canWrite: true, state, commit })('messaging_enabled', {});
    expect(commit).not.toHaveBeenCalled();
  });
});
