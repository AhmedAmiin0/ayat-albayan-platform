import { TabPanel, Tabs, t } from '@ab/web-kit';
import { EndedNote } from '@/features/people/staff/records/StaffFilePage/EndedNote';
import { FactsTab } from '@/features/people/staff/records/StaffFilePage/FactsTab';
import { FileDialogs } from '@/features/people/staff/records/StaffFilePage/FileDialogs';
import { StaffFileHead } from '@/features/people/staff/records/StaffFilePage/StaffFileHead';
import { WorkTab } from '@/features/people/staff/records/StaffFilePage/WorkTab';
import { STAFF_FILE_TABS_ID } from './staff-file-view.helpers';
import type { StaffFileViewProps } from './StaffFileView.types';
import { useStaffFileView } from './use-staff-file-view';

/** The head above one part of the file at a time, kept in ?tab=. */
export function StaffFileView(props: StaffFileViewProps) {
  const { person, tab, onTab } = props;
  const { title, tabs, onEdit, onEnd, onUndo, task, close } = useStaffFileView(props);
  return (
    <>
      <StaffFileHead person={person} titleRef={title} onEdit={onEdit} onEnd={onEnd} />
      <EndedNote person={person} onUndo={onUndo} />
      <Tabs
        label={t.hr.file.tabsLabel}
        tabs={tabs}
        value={tab}
        onChange={onTab}
        idPrefix={STAFF_FILE_TABS_ID}
      />
      <TabPanel idPrefix={STAFF_FILE_TABS_ID} value={tab}>
        {tab === 'data' ? (
          <FactsTab person={person} onEdit={onEdit} />
        ) : (
          <WorkTab person={person} />
        )}
      </TabPanel>
      <FileDialogs person={person} task={task} onClose={close} />
    </>
  );
}
