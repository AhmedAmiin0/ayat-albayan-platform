import type { TemplateCreateInput } from './template-create';
import { TEACHER_REPORT_BUTTON_URL } from './teacher-lesson-v3';

/**
 * The Meet button's page: GET /meet/<token> on the API, a signed, expiring 302 to the lesson's
 * stored link (a token of its own purpose: a /join token never opens it).
 */
export const TEACHER_MEET_BUTTON_URL = 'https://api.ayatalbayan.com/meet/{{1}}';

/** {{1}}…{{6}} in order: the producer fills them (teacher-lesson.v4.ts in the API). */
export const TEACHER_LESSON_V4_PARAMS = [
  'teacher_name',
  'student_names',
  'student_codes',
  'lesson_when',
  'lesson_duration',
  'meeting_place',
] as const;

// {{6}} names the Meet button: v4 goes only on a lesson held on Meet. The meeting_place sample
// is pinned to migration 20261217000500.
const BODY = [
  'السلام عليكم ورحمة الله وبركاته',
  'الأستاذ/ة {{1}}، تحية طيبة من أكاديمية آيات البيان.',
  'لديك حلقة مع: {{2}}',
  'كود الطالب: {{3}}',
  'الموعد بتوقيتك: {{4}}',
  'مدة الحلقة: {{5}}',
  'مكان الحلقة: {{6}}',
  'نرجو الدخول قبل الموعد بخمس دقائق، وتسجيل تقرير الحلقة بعد انتهائها عبر زر «تقرير الحلقة».',
  'وإذا طرأ ما يمنعك من حضور الحلقة، فنرجو الرد على هذه الرسالة.',
].join('\n');

const SAMPLES: Readonly<Record<(typeof TEACHER_LESSON_V4_PARAMS)[number], string>> = {
  teacher_name: 'أبرار',
  student_names: 'سهيلة ومريم',
  student_codes: 'AB-0101، AB-0102',
  lesson_when: 'الأحد 8 نوفمبر 5:00 م',
  lesson_duration: '30 دقيقة',
  meeting_place: 'غرفة الأكاديمية: https://app.ayatalbayan.com/classroom/0b5c · وزر «Google Meet» رابط احتياطي',
};

/** A token-shaped sample suffix for Meta's reviewer (never a real token). */
const SAMPLE_TOKEN = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA.BBBBBBBBBBBBBBBBBBBBBB';

/** The registry row as template creation takes it (validated by templateCreateSchema in a test). */
export const TEACHER_LESSON_V4: TemplateCreateInput = {
  key: 'teacher_lesson_v4',
  line: 'notifications',
  category: 'utility',
  language: 'ar',
  header: null,
  body: BODY,
  footer: 'أكاديمية آيات البيان',
  params: TEACHER_LESSON_V4_PARAMS.map((name) => ({ name, sample: SAMPLES[name] })),
  buttons: [
    { type: 'url', text: 'Google Meet', url: TEACHER_MEET_BUTTON_URL, example: SAMPLE_TOKEN },
    { type: 'url', text: 'تقرير الحلقة', url: TEACHER_REPORT_BUTTON_URL, example: SAMPLE_TOKEN },
  ],
};
