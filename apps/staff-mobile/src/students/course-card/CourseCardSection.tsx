import { extendOffered } from '@ab/client-core';
import type { RouteOwner as CardTree } from '@ab/catalog';
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { t } from '@ab/mobile-kit';
import { SectionLabel } from '@/core/ui/surface/SectionLabel';
import { CourseActionsSection } from '@/students/course-actions/CourseActionsSection';
import { CoursePauseSection } from '@/students/course-pause/CoursePauseSection';
import { useCourseCard } from './course-card-api';
import { BookCourseButton } from './BookCourseButton';
import { CardBox } from './CardBox';

interface CourseCardSectionProps {
  studentId: string;
  /** Whose route reads the card: the admin's file or the assistant's screen. */
  tree: CardTree;
  /** The package (sales' current one); absent = the server's current package. */
  subscriptionId?: string | null | undefined;
  /** Sales need her student too; either way a course named in `movesOf` or shown on the card. */
  moves?: boolean;
  /** The package whose course the moves change (sales). */
  movesOf?: string | null | undefined;
  extra?: ReactNode;
  upcoming?: ReactNode;
  /** The guardian's phone: the stop's done block opens the chat. */
  chatPhone?: string | undefined;
}

type Moves = Pick<CourseCardSectionProps, 'moves' | 'movesOf'>;

/** Lessons on another student's course alone are nothing of their own to change (R-SCH-13). */
const hasMoves = ({ moves = true, movesOf }: Moves, hasOwnCourse: boolean): boolean =>
  moves && (Boolean(movesOf) || hasOwnCourse);

/** Each action behind its key; moves need a booked course, so no dead end on course_not_found. */
export function CourseCardSection(props: CourseCardSectionProps) {
  const { studentId, tree } = props;
  const card = useCourseCard({ studentId, tree }).data;
  return (
    <View style={{ gap: 12 }}>
      <SectionLabel>{t.courseCard.title}</SectionLabel>
      <CardBox card={card} upcoming={props.upcoming} />
      {/* The assistant's student screen has its own wizard button above the card. */}
      {tree === 'admin' ? <BookCourseButton studentId={studentId} card={card} /> : null}
      <SectionLabel>{t.courseCard.actions}</SectionLabel>
      <View>
        <CoursePauseSection studentId={studentId} />
        <CourseActionsSection
          studentId={studentId}
          subscriptionId={props.subscriptionId}
          moves={hasMoves(props, Boolean(card?.course))}
          movesOf={props.movesOf}
          extend={extendOffered(card)}
          extra={props.extra}
          chatPhone={props.chatPhone}
        />
      </View>
    </View>
  );
}
