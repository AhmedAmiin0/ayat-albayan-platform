import { t } from '@ab/web-kit/lib/i18n/i18n';

const JOINING = { title: t.classroom.joining, body: null };

export const stageWords = (joining: boolean) => (joining ? JOINING : t.roomFlow.waiting);
