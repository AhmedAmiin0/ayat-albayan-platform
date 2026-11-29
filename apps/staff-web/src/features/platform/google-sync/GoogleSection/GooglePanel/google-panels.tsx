import type { ReactNode } from 'react';
import { ConnectionCard } from '@/features/platform/google-sync/connection/ConnectionCard';
import { DriveCard } from '@/features/platform/google-sync/connection/DriveCard';
import { SyncLog } from '@/features/platform/google-sync/log/SyncLog';
import { StudentMap } from '@/features/platform/google-sync/mapping/StudentMap';
import { TeacherMap } from '@/features/platform/google-sync/mapping/TeacherMap';
import { SyncSwitches } from '@/features/platform/google-sync/SyncSwitches';
import type { GoogleTab } from '@/features/platform/google-sync/GoogleSection/google-tab.schemas';
import type { GooglePanelProps } from './GooglePanel.types';

type Render = (props: Omit<GooglePanelProps, 'tab'>) => ReactNode;

export const GOOGLE_PANELS: Record<GoogleTab, Render> = {
  connection: ({ status, onNote }) => (
    <>
      <ConnectionCard status={status} onNote={onNote} />
      <SyncSwitches status={status} onNote={onNote} />
      <DriveCard status={status} onNote={onNote} />
    </>
  ),
  teachers: ({ status, onNote }) => (
    <TeacherMap calendars={status.discovery?.calendars ?? []} onNote={onNote} />
  ),
  students: ({ onNote }) => <StudentMap onNote={onNote} />,
  log: ({ status, onNote }) => <SyncLog status={status} onNote={onNote} />,
};
