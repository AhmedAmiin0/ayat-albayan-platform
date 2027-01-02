import { hrSettingsView, type HrSettingsView } from '@ab/shared';
import { SETTING_DEFAULTS, type AcademySettings } from '@ab/settings';
import type { MockCall } from '@ab/testing/mock-call';
import { fireEvent, screen } from '@testing-library/react';
import { useState } from 'react';
import { t } from '@ab/web-kit';
import { HrSettingsPage } from '@/features/people/staff/settings';
import type { HrTab } from '@/features/people/staff/settings/hr-tabs.schemas';
import { renderHr, type HrRender } from './hr-harness';

// Tests only: the settings page with its tab held in state, as the router holds it in the URL.

function SettingsHost({ initial }: { initial: HrTab }) {
  const [tab, setTab] = useState<HrTab>(initial);
  return <HrSettingsPage head={<h1>head</h1>} tab={tab} onTab={setTab} />;
}

/** GET /hr/settings as the server works it out of the stored switches and values. */
export const hrView = (patch: Partial<AcademySettings> = {}): HrSettingsView =>
  hrSettingsView({ ...SETTING_DEFAULTS, ...patch });

/** The module and its staff file switched on. */
export const FILE_ON = { hr_enabled: true, hr_staff_file_enabled: true } as const;

export interface SettingsScene extends HrRender {
  stored?: Partial<AcademySettings>;
  tab?: HrTab;
}

/** The page over the stored switches; the two lists answer empty unless the test says more. */
export async function openSettings(api: MockCall, scene: SettingsScene = {}) {
  const { stored = {}, tab = 'parts', ...rest } = scene;
  api.answer('GET', '/hr/settings', hrView(stored));
  const client = renderHr(<SettingsHost initial={tab} />, rest);
  await screen.findByRole('tablist', { name: t.hr.settingsPage.tabsLabel });
  return client;
}

export const switchOf = (name: string) => screen.getByRole<HTMLInputElement>('switch', { name });

/** Presses a switch and, where turning it on asks first, says yes. */
export function pressSwitch(name: string): void {
  fireEvent.click(switchOf(name));
  const yes = screen.queryByRole('button', { name: t.hr.settingsPage.older.yes });
  if (yes) fireEvent.click(yes);
}
