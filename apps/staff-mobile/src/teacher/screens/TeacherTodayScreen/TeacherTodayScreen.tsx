import { router } from 'expo-router';
import { RefreshControl, ScrollView } from 'react-native';
import { useLessonDetails } from '@/calendar';
import { Screen, useTabBarInset, Notice } from '@ab/mobile-kit';
import { TodayAlerts, useHomePrefs } from '@/teacher/alerts';
import { TeacherLessonSheet, useTimedNotice } from '@/teacher/lesson-actions';
import { shownDay } from '@/teacher/today/day-prefs';
import { TeacherDayEnd } from '@/teacher/today/TeacherDayEnd';
import { TeacherHero } from '@/teacher/today/TeacherHero';
import { TodayEnded } from '@/teacher/today/TodayEnded';
import { TodayLoad } from '@/teacher/today/TodayLoad';
import { TodayRest } from '@/teacher/today/TodayRest';
import { useTeacherToday } from '@/teacher/today/use-teacher-today';
import { TodayHeader } from '@/today';
import { reportFormHref, type FormTarget } from '@/core/lib/reports';

const formHref = reportFormHref('/teacher/today/report');
const toReport = (target: FormTarget) => router.push(formHref(target));

/** Today (R-TCH-03, R-MOB-02, docs/48): one lead per lesson; offline the day stays (R-MOB-03). */
export function TeacherTodayScreen() {
  const v = useTeacherToday();
  const notice = useTimedNotice();
  const details = useLessonDetails(v.ahead.data);
  const inset = useTabBarInset();
  const prefs = useHomePrefs();
  const compact = prefs.density === 'compact';
  const rows = { onOpen: details.open, onReport: toReport, onNotice: notice.show, compact };
  const day = shownDay(v.day, prefs);
  const alerts = { now: v.now, tz: v.tz, onOpen: details.open, onReport: toReport };
  const hero = day.hero;
  return (
    <Screen list>
      <ScrollView
        testID="teacher-today"
        style={{ flex: 1, marginHorizontal: -16 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24 + inset, gap: 16 }}
        refreshControl={<RefreshControl {...v.pull} />}
      >
        <TodayHeader now={v.now} tree="teacher" stale={v.stale} dateLine={v.dateLine} />
        {notice.text ? <Notice message={notice.text} /> : null}
        {v.ahead.data ? <TodayAlerts {...alerts} lessons={v.ahead.data} /> : null}
        {hero ? (
          <TeacherHero
            key={hero.lesson.id}
            hero={hero}
            onDetails={() => details.open(hero.lesson)}
            onNotice={notice.show}
            onReport={toReport}
          />
        ) : null}
        <TodayRest lessons={day.rest} noOther={day.noOther} rows={rows} />
        <TodayEnded lessons={day.ended} rows={rows} />
        <TeacherDayEnd kind={day.dayEnd} next={day.next} />
        <TodayLoad query={v.ahead} />
      </ScrollView>
      <TeacherLessonSheet
        lesson={details.lesson}
        onClose={details.close}
        onNotice={notice.show}
        onReport={toReport}
      />
    </Screen>
  );
}
