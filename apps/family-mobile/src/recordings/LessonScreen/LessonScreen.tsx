import { FamilyHeader, FamilyPage } from '@/nav';
import { LoadState } from '@/ui';
import { LessonBody } from '@/recordings/LessonBody';
import { LessonJoin } from './LessonJoin';
import { useLessonScreen } from './use-lesson-screen';

/**
 * Recording, report and staff files show only once the report was sent; a lesson opened before
 * or during its time (e.g. from a notification) also offers its way in.
 */
export function LessonScreen() {
  const { params, page, title, subtitle } = useLessonScreen();
  return (
    <FamilyPage
      header={<FamilyHeader title={title} subtitle={subtitle} back />}
      onRefresh={() => page.refetch()}
    >
      <LessonJoin lessonId={params.id} />
      <LoadState query={page}>
        {(data) => (data ? <LessonBody view={data} studentId={params.student} /> : null)}
      </LoadState>
    </FamilyPage>
  );
}
