import { canMute, JOIN_ROLES } from '@ab/schedule';
import { describe, expect, it } from 'vitest';
import ar from '../../i18n/ar.json' with { type: 'json' };
import en from '../../i18n/en.json' with { type: 'json' };

const closersOf = (who: (typeof JOIN_ROLES)[number]) => JOIN_ROLES.filter((r) => canMute(r, who));

describe('who turned off one’s microphone or camera, in words true for every reader', () => {
  it('only an admin can do it to a teacher, and staff or the teacher to a guest', () => {
    expect(closersOf('teacher')).toEqual(['admin']);
    expect(closersOf('guest').sort()).toEqual(['admin', 'assistant', 'teacher']);
  });

  it.each([
    ['ar', ar, 'الإدارة أو المعلم/ة'],
    ['en', en, 'Academy staff'],
  ] as const)(
    '%s: names them all, and the teacher of either sex',
    (_, { classroom, mobileRoom }, who) => {
      expect(classroom.mute.byStaff).toContain(who);
      expect(classroom.mute.camByStaff).toContain(who);
      expect(mobileRoom.cam.bothByStaff).toContain(who);
    },
  );
});

describe('a camera that did not start', () => {
  it('blames the connection first, as an app that holds the camera brings no card on Android', () => {
    expect(ar.mobileRoom.cam.failed).toMatch(/الإنترنت.*تطبيق آخر/);
    expect(en.mobileRoom.cam.failed).toMatch(/internet connection.*other app/);
  });
});
