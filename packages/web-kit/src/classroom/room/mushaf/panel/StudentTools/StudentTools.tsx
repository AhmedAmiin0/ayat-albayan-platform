import { ToolPicker } from '@ab/web-kit/classroom/room/mushaf/panel/ToolPicker';
import { roomWords } from '@ab/web-kit/classroom/room/mushaf/room/room-words';
import type { StudentToolsProps } from './StudentTools.types';
import { useStudentTools } from './use-student-tools';

/** The student's point and shade tools, while the teacher allows them. */
export function StudentTools(props: StudentToolsProps) {
  const { shown } = useStudentTools(props);
  if (!shown) return null;
  return (
    <section
      aria-label={roomWords(props.room).tools.title}
      className="flex flex-col gap-2 rounded-lg border border-rule bg-page p-4"
    >
      <p className="text-xs text-ink-2">{roomWords(props.room).studentHint}</p>
      <ToolPicker room={props.room} pen={props.pen} />
    </section>
  );
}
