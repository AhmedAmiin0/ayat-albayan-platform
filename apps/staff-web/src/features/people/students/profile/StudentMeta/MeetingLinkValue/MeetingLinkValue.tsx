import { t } from '@ab/web-kit';
import type { MeetingLinkValueProps } from './MeetingLinkValue.types';

export function MeetingLinkValue({ link, classroom }: MeetingLinkValueProps) {
  const none = classroom ? t.students.classroomLink : '—';
  if (!link) return <span>{none}</span>;
  return (
    <a
      href={link}
      target="_blank"
      rel="noreferrer"
      dir="ltr"
      className="block truncate py-3 text-lapis underline underline-offset-4 sm:py-0"
    >
      {link.replace(/^https?:\/\//, '')}
    </a>
  );
}
