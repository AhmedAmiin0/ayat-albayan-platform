import type { GoogleSyncSettings } from '@ab/catalog';
import { t } from '@ab/mobile-kit';

/** Read from GET /admin/google/status. */
export const GOOGLE_GROUP = 'google';

interface GoogleValue {
  label: string;
  value: string;
}

const NONE = '—';

function shown(s: GoogleSyncSettings): string[] {
  const gs = t.googleSync.switches;
  return [
    s.enabled ? gs.on : gs.off,
    s.mode === 'live' ? gs.live : gs.dryRun,
    t.settingsValues.units.days.other.replace('{n}', String(s.window_days)),
  ];
}

/** Read-only, edited on its own page; a dash shows before the status loads. */
export function googleValues(s: GoogleSyncSettings | undefined): GoogleValue[] {
  const gs = t.googleSync.switches;
  const [enabled = NONE, mode = NONE, window = NONE] = s ? shown(s) : [];
  return [
    { label: gs.enabled, value: enabled },
    { label: gs.mode, value: mode },
    { label: gs.window, value: window },
  ];
}
