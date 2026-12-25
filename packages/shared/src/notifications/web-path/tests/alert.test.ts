import { describe, expect, it } from 'vitest';
import { webNotificationPath } from '../web-path';

const STUDENT = '3f1c2a5e-8b7d-4c1e-9a2b-1d2e3f4a5b6c';
const alert = (studentId?: unknown) => ({ kind: 'google_sync_alert', studentId });

describe('webNotificationPath: an alert of the system about one student’s report', () => {
  it('opens that student’s report history, where the PDF is asked for again', () => {
    expect(webNotificationPath(alert(STUDENT), 'admin')).toBe(`/admin/students/${STUDENT}/reports`);
  });

  it('without a valid student it opens «مزامنة Google», never a crafted path', () => {
    for (const bad of [undefined, '../../x', 7]) {
      expect(webNotificationPath(alert(bad), 'admin')).toBe('/admin/settings/google');
    }
  });

  it('is for admins only: anyone else goes home', () => {
    expect(webNotificationPath(alert(STUDENT), 'teacher')).toBe('/teacher');
  });
});
