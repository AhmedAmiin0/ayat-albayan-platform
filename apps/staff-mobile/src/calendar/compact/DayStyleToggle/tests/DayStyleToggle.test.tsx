import { createScheduleView } from '@ab/client-core';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { t } from '@ab/mobile-kit';
import { asyncStateStorage } from '@/core/lib/storage/state-storage.async.adapter';
import { DayStyleToggle } from '@/calendar/compact/DayStyleToggle';

const store = createScheduleView(asyncStateStorage, 'ab.schedule.toggle-test');

test('one tap switches the detailed day to the compact list and back, named each time', async () => {
  await render(<DayStyleToggle store={store} />);
  const detailed = `${t.schedule.dayStyleLabel}: ${t.schedule.viewDetailed}`;
  await fireEvent.press(screen.getByRole('button', { name: detailed }));
  expect(store.getState().dayStyle).toBe('compact');
  const compact = screen.getByRole('button', {
    name: `${t.schedule.dayStyleLabel}: ${t.schedule.viewCompact}`,
  });
  expect(compact.props.accessibilityState).toMatchObject({ selected: true });
  await fireEvent.press(compact);
  expect(store.getState().dayStyle).toBe('detailed');
});
