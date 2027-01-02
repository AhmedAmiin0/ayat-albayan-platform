import { Inject, Injectable } from '@nestjs/common';
import { ClassroomRepo, type JoinLinkRow } from '@/modules/teaching/classroom/classroom.repo';
import { StudentLinkRepo } from '@/modules/teaching/classroom/student-link/student-link.repo';
import { SameHourLesson } from '@/modules/teaching/lesson-links';
import { FamilyJoinLinks } from './family-join.links';
import { JoinLinkResolver } from './join-link.resolver';

/**
 * A /join link whose lesson moved away opens the one that took its place at the same hour. A
 * family's own link enters by the student's row of that lesson, the one a removal from the room
 * is kept on; a link staff sent keeps its row.
 */
@Injectable()
export class SameHourLinkResolver extends JoinLinkResolver {
  constructor(
    @Inject(ClassroomRepo) private readonly rooms: ClassroomRepo,
    @Inject(StudentLinkRepo) private readonly rowsOf: StudentLinkRepo,
    @Inject(FamilyJoinLinks) family: FamilyJoinLinks,
    private readonly sameHour: SameHourLesson,
  ) {
    super(rooms, rowsOf, family);
  }

  override async resolve(token: string, now: Date): Promise<JoinLinkRow | null> {
    const link = await super.resolve(token, now);
    if (!link || link.revoked_at) return link;
    const lesson = await this.rooms.lesson(link.lesson_id);
    const next = lesson && (await this.sameHour.after(lesson));
    return next ? this.moved(link, next) : link;
  }

  private async moved(link: JoinLinkRow, lessonId: string): Promise<JoinLinkRow | null> {
    if (!link.student_id) return { ...link, lesson_id: lessonId };
    const lesson = await this.rooms.lesson(lessonId);
    if (!lesson) return link;
    const row = await this.rowsOf.lessonLinkId({ lesson, studentId: link.student_id });
    return this.rooms.linkById(row);
  }
}
