import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { t } from '@ab/mobile-kit';
import { AdminOpsSection } from './AdminOpsSection';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

test('«الإدارة» lists the three screens and each opens its route', async () => {
  await render(<AdminOpsSection />);
  expect(screen.getByRole('header', { name: t.mobileAdmin.section })).toBeTruthy();
  await fireEvent.press(screen.getByRole('button', { name: t.mobileAdmin.rows.dashboard }));
  expect(router.push).toHaveBeenCalledWith('/more/ops/dashboard');
  await fireEvent.press(screen.getByRole('button', { name: t.mobileAdmin.rows.settings }));
  expect(router.push).toHaveBeenCalledWith('/more/ops/settings');
  await fireEvent.press(screen.getByRole('button', { name: t.mobileAdmin.rows.activity }));
  expect(router.push).toHaveBeenCalledWith('/more/ops/activity');
});

test('«أقسام التواصل» opens its screen with settings.read, and is gone without it', async () => {
  await render(<AdminOpsSection can={(p) => p === 'settings.read'} />);
  await fireEvent.press(screen.getByRole('button', { name: t.crmSections.title }));
  expect(router.push).toHaveBeenCalledWith('/more/ops/settings/crm-sections');
  await render(<AdminOpsSection can={(p) => p === 'dashboard.read'} />);
  expect(screen.queryByRole('button', { name: t.crmSections.title })).toBeNull();
});
