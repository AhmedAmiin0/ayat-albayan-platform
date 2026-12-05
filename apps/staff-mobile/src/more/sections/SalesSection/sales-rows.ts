import { t } from '@ab/mobile-kit';

export const salesRows = () =>
  [
    { route: 'salesSubscriptions', title: t.sales.nav.subscriptions, href: '/more/sales/subscriptions' },
    { route: 'salesStudents', title: t.sales.nav.allStudents, href: '/more/sales/students' },
    { route: 'salesTeachers', title: t.sales.nav.teachers, href: '/more/sales/teachers' },
    { route: 'salesLive', title: t.sales.nav.live, href: '/more/sales/live' },
    { route: 'salesSchedule', title: t.sales.nav.academySchedule, href: '/more/sales/schedule' },
    { route: 'salesEarnings', title: t.assistantPortal.nav.earnings, href: '/more/sales/earnings' },
  ] as const;
