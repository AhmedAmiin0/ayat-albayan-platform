import type { MouseEvent } from 'react';
import { clickToChatLink, readableName } from '@ab/core';
import { Icon, IconButton, iconButtonClass, t } from '@ab/web-kit';
import { ChatLink } from '@/features/messaging/chat-link';
import type { StudentListItem } from '@ab/shared';

type StudentRowActionsProps = { row: StudentListItem; onOpen: (studentId: string) => void };

/** Row clicks open the profile; the actions must not trigger it too. */
const own = (e: MouseEvent) => e.stopPropagation();

/** Always-visible row actions named after the row (docs/07 §6, R-MSG-03); the in-app chat first. */
export function StudentRowActions({ row, onOpen }: StudentRowActionsProps) {
  const guardian = readableName(row.guardian_name) ?? t.students.family.noGuardianName;
  return (
    <div className="flex">
      <ChatLink phone={row.guardian_phone} label={t.inbox.openThread.replace('{name}', guardian)} />
      <a
        href={clickToChatLink(row.guardian_phone)}
        target="_blank"
        rel="noreferrer"
        aria-label={t.students.whatsappTo.replace('{name}', guardian)}
        title={t.students.whatsappTo.replace('{name}', guardian)}
        className={iconButtonClass}
        onClick={own}
      >
        <Icon name="external" />
      </a>
      <IconButton
        label={t.students.openProfile.replace('{name}', row.name)}
        onClick={(e) => {
          own(e);
          onOpen(row.id);
        }}
      >
        <Icon name="chevron-left" />
      </IconButton>
    </div>
  );
}
