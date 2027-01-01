import { fireEvent, screen } from '@testing-library/react-native';
import type { MockCall } from '@ab/testing/mock-call';
import { renderWithQuery } from '@/test/query';
import { settings } from '@/ops/shared/fixtures';
import { groupLabel } from '@/ops/values/lib/value-groups';
import { labelOf } from '@/ops/values/lib/value-text';
import { aRule } from '@/ops/values/testing/gender-rule.builder';
import { meta, WRITER } from '@/ops/values/testing/values-fixtures';
import { ValuesScreen } from '@/ops/values/screens/ValuesScreen/ValuesScreen';

// Stored values differ from the defaults (5 weeks, 180 days) so the reset action shows.
const stored = { ...settings, booking_horizon_weeks: 8, activity_retention_days: 90 };

export function serveValues(api: MockCall) {
  const reads: Record<string, unknown> = {
    '/auth/me': { role: 'admin', permissions: WRITER },
    '/config/meta': meta,
    '/settings/gender-rule': aRule(),
  };
  api.onRead(({ path: p }) => Promise.resolve(reads[p] ?? stored));
  api.onWrite(() => stored);
}

export const HORIZON = labelOf('booking_horizon_weeks');
export const openRow = async (label: string, group?: Parameters<typeof groupLabel>[0]) => {
  await renderWithQuery(<ValuesScreen />);
  await screen.findByText(HORIZON);
  if (group)
    await fireEvent.press(
      screen.getByRole('radio', { name: new RegExp(groupLabel(group).replace(/[()]/g, '.')) }),
    );
  await fireEvent.press(await screen.findByRole('button', { name: new RegExp(`«${label}»`) }));
  return screen.getByTestId('value-sheet');
};
