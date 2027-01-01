import { describe, expect, it } from 'vitest';
import ar from '../../i18n/ar.json' with { type: 'json' };
import en from '../../i18n/en.json' with { type: 'json' };

// Lessons are not recorded any more; older recordings may still be shown to their family until
// they are deleted. Live sound, video and a shared screen reach the room only and are not stored.

const bundles = { ar, en };

describe.each(Object.entries(bundles))(
  '%s: no text says a lesson is being recorded now',
  (_, b) => {
    it('the recordings lists speak of earlier lessons only', () => {
      expect(b.studentRecordings.hint).toBe(b.mobileStudentFile.recordings.hint);
      expect('emptyMeet' in b.lessonFiles).toBe(false);
      expect('emptyRoom' in b.lessonFiles).toBe(false);
    });

    it('the meeting length hint no longer promises a kept recording', () => {
      expect(b.settings.hints.meetingMaxMinutes).not.toMatch(/recording|تسجيل/);
    });
  },
);

describe('ar: the exact wording', () => {
  it('recordings lists and their empty state', () => {
    expect(ar.studentRecordings.hint).toBe('تظهر هنا تسجيلات الحلقات السابقة. لا تُسجَّل الحلقات الآن.');
    expect(ar.lessonFiles.recordingsHint).toBe(
      'تسجيلات حلقات سابقة عُقدت في غرفة الأكاديمية. تُفتح داخل التطبيق، وتتابع من حيث توقفت.',
    );
    expect(ar.familyFiles.mixedHint).toBe(
      'تسجيلات صوتية ومرئية لحلقات سابقة عُقدت في غرفة الأكاديمية. تُفتح داخل التطبيق، وتتابع من حيث توقفت.',
    );
    expect(ar.lessonFiles.emptyShared).toBe('لا توجد تسجيلات متاحة من حلقات {name}.');
    expect(ar.lessonFiles.emptyNote).toBe(
      'لا تُسجَّل الحلقات. يظهر هنا تسجيل حلقة سابقة فقط إذا أتاحته الأكاديمية، ولا تُعرض تسجيلات الحلقات الجماعية.',
    );
  });

  it('the send failure of an empty WhatsApp balance', () => {
    expect(ar.messages.errors.wa_payment_hold).toBe(
      'رصيد مزوّد واتساب فارغ أو وسيلة الدفع غير صالحة، وعلى المدير شحن الرصيد. بعدها تُرسل الرسالة تلقائيًا ما لم تنتهِ صلاحيتها، وأقصى انتظار 48 ساعة من موعد إرسالها.',
    );
  });
});

describe('the privacy and deletion pages', () => {
  it('ar: not recorded, earlier recordings until deleted, live media and screens not stored', () => {
    const p = ar.legal.privacy.sections;
    expect(p.data.items.recordings).toBe(
      'لا تُسجَّل الحلقات. قد تبقى تسجيلات حلقات سابقة عُقدت في الفصل الإلكتروني للأكاديمية متاحةً لأسرة تلك الحلقة حتى تُحذف، ولا ترى الأسرة منها إلا ما تتيحه الأكاديمية.',
    );
    expect(p.data.items.live).toBe(
      'يصل الصوت والصورة في الحلقة المباشرة، وشاشة الهاتف عند مشاركتها، إلى الحاضرين في الغرفة في تلك اللحظة فقط، ولا يُحفظ شيء منها. لا تُشارَك شاشة الطالب إلا بعد أن يسمح المعلم/ة ويطلب الهاتف الموافقة.',
    );
    expect(p.devices.title).toBe('الكاميرا والميكروفون والصور والشاشة');
    expect(p.devices.body).toContain('ولمشاركة شاشتك في الحلقة بعد أن يسمح المعلم/ة');
    expect(p.retention.items.recordings).toMatch(/^تبقى تسجيلات الحلقات السابقة /);
    expect(ar.legal.deletion.sections.deleted.items.recordings).toBe('تسجيلات الحلقات السابقة.');
  });

  it('en: not recorded, earlier recordings until deleted, live media and screens not stored', () => {
    const p = en.legal.privacy.sections;
    expect(p.data.items.recordings).toBe(
      "Lessons are not recorded. Recordings of earlier lessons held in the academy's online classroom may still be shown to the family of that lesson until they are deleted; a family sees only the ones the academy makes available.",
    );
    expect(p.data.items.live).toBe(
      "Sound and video in a live lesson, and a phone's screen when someone shares it, go only to the people in the room at that moment and none of it is stored. A student's screen is shared only after the teacher allows it and the phone asks for consent.",
    );
    expect(p.devices.title).toBe('Camera, microphone, photos and screen');
    expect(p.devices.body).toContain(
      'to share your screen in a lesson after the teacher allows it',
    );
    expect(p.retention.items.recordings).toMatch(/^Recordings of earlier lessons are kept /);
    expect(en.legal.deletion.sections.deleted.items.recordings).toBe(
      'Recordings of earlier lessons.',
    );
  });

  it('ar and en list the same privacy data points, in the same order', () => {
    const keys = (o: object) => Object.keys(o);
    expect(keys(ar.legal.privacy.sections.data.items)).toEqual(
      keys(en.legal.privacy.sections.data.items),
    );
  });
});

describe('en: the exact wording', () => {
  it('recordings lists and their empty state', () => {
    expect(en.studentRecordings.hint).toBe(
      'Recordings of earlier lessons are listed here. Lessons are not recorded now.',
    );
    expect(en.lessonFiles.emptyShared).toBe("No recordings of {name}'s lessons are available.");
    expect(en.lessonFiles.emptyNote).toBe(
      'Lessons are not recorded. A recording of an earlier lesson shows here only when the academy makes it available. Group lesson recordings are not shown.',
    );
  });

  it('the send failure of an empty WhatsApp balance', () => {
    expect(en.messages.errors.wa_payment_hold).toBe(
      "The WhatsApp provider's balance is empty or its payment method is not valid: an admin must top it up. The message then goes out automatically unless it has expired; it waits at most 48 hours from when it was due.",
    );
  });
});
