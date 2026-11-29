import { vi } from 'vitest';
import type { SalesFamilyState } from '@/features/sales/sales-money/use-sales-family-actions/use-sales-family-actions.types';

export const fakeState = (): SalesFamilyState => ({
  opened: null,
  setOpened: vi.fn(),
  course: null,
  setCourse: vi.fn(),
  registering: null,
  setRegistering: vi.fn(),
  checking: false,
  setChecking: vi.fn(),
  trialFor: null,
  setTrialFor: vi.fn(),
  choosing: null,
  setChoosing: vi.fn(),
  linkingFamily: null,
  setLinkingFamily: vi.fn(),
  linked: null,
  setLinked: vi.fn(),
  linkDone: vi.fn(),
});
