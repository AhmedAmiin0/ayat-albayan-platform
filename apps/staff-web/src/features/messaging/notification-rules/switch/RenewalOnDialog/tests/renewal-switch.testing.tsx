import { fireEvent, screen, within } from '@testing-library/react';
import type { NotificationKey } from '@ab/shared';
import { expect, type Mock } from 'vitest';
import { t } from '@ab/web-kit';
import {
  findRow,
  overview,
  renderRules,
} from '@/features/messaging/notification-rules/rules-test-kit';

// Each test file mocks the api, the router's Link and use-permissions.

export const KEY = 'package_renewal';
export const PREVIEW = '/admin/package-renewals/preview';
const words = t.notificationRules;
const name = t.notificationCatalogue.entries[KEY].name;

/** The title of an ordinary question about this row. */
export const titled = (title: string): string => title.replace('{name}', name);

interface Press {
  read: Mock;
  /** Another row of the page that is switched off. */
  held?: NotificationKey | undefined;
  /** The row's switch before the press. */
  enabled: boolean;
  preview: () => Promise<unknown>;
}

/** The rules page with this row on or off; its switch is pressed. */
export async function pressSwitch({ read, enabled, preview, held }: Press): Promise<void> {
  const data = overview();
  const rule = data.entries.find((e) => e.key === KEY)?.rule;
  if (rule) rule.enabled = enabled;
  const other = data.entries.find((e) => e.key === held);
  if (other) Object.assign(other, { state: 'off', blocker: 'row_off' });
  renderRules({ read, data });
  const others = read.getMockImplementation();
  read.mockImplementation((path: string): unknown =>
    path === PREVIEW ? preview() : others?.(path),
  );
  const row = await findRow(KEY);
  fireEvent.click(within(row).getByRole('switch', { name: titled(words.switchName) }));
}

/** Pressed on: the list of finished packages, as the dialog shows it. */
export async function turnOn(read: Mock, preview: () => Promise<unknown>, held?: NotificationKey) {
  await pressSwitch({ read, enabled: false, preview, held });
  const dialog = screen.getByRole('dialog', { name: titled(words.familyOn.title) });
  return within(dialog);
}
type OnDialog = Awaited<ReturnType<typeof turnOn>>;

/** The tick that the reminder of today was switched off first. */
export const sayStopped = (dialog: OnDialog): void => {
  const { oldReminderStopped } = t.paymentLinks.auto.preview;
  fireEvent.click(dialog.getByRole('checkbox', { name: oldReminderStopped }));
};

export const yesOf = (dialog: OnDialog): HTMLButtonElement =>
  dialog.getByRole('button', { name: words.familyOn.yes });

export const expectYes = (dialog: OnDialog, state: 'ready' | 'resting'): void =>
  expect([yesOf(dialog).disabled ? 'resting' : 'ready']).toEqual([state]);
