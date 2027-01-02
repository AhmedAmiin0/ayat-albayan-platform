import { fireEvent, screen, within } from '@testing-library/react';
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
  /** The row's switch before the press. */
  enabled: boolean;
  preview: () => Promise<unknown>;
}

/** The rules page with this row on or off; its switch is pressed. */
export async function pressSwitch({ read, enabled, preview }: Press): Promise<void> {
  const data = overview();
  const rule = data.entries.find((e) => e.key === KEY)?.rule;
  if (rule) rule.enabled = enabled;
  renderRules({ read, data });
  const others = read.getMockImplementation();
  read.mockImplementation((path: string): unknown =>
    path === PREVIEW ? preview() : others?.(path),
  );
  const row = await findRow(KEY);
  fireEvent.click(within(row).getByRole('switch', { name: titled(words.switchName) }));
}

/** Pressed on: the list of finished packages, as the dialog shows it. */
export async function turnOn(read: Mock, preview: () => Promise<unknown>) {
  await pressSwitch({ read, enabled: false, preview });
  const dialog = screen.getByRole('dialog', { name: t.paymentLinks.auto.preview.title });
  return within(dialog);
}
type OnDialog = Awaited<ReturnType<typeof turnOn>>;

export const yesOf = (dialog: OnDialog): HTMLButtonElement =>
  dialog.getByRole('button', { name: words.familyOn.yes });

export const expectYes = (dialog: OnDialog, state: 'ready' | 'resting'): void =>
  expect([yesOf(dialog).disabled ? 'resting' : 'ready']).toEqual([state]);
