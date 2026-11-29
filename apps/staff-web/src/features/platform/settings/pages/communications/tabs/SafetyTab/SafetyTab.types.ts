import type { AcademySettings } from '@ab/settings';
import type { SegmentOption } from '@ab/web-kit';
import type { IntegrationDrafts } from '@/features/platform/integrations';
import type { SafetyDriver } from './safety-drivers';

export interface SafetyTabProps {
  settings: AcademySettings;
  onNote: (message: string) => void;
  /** Held above the tabs, so switching the driver or the tab keeps unsaved values. */
  drafts?: IntegrationDrafts | undefined;
}

export interface SafetyTabView {
  driver: SafetyDriver;
  title: string;
  options: SegmentOption<SafetyDriver>[];
  onDriver: (driver: SafetyDriver) => void;
}
