import type { GoogleStudentMapInput, GoogleStudentMapRow, GoogleTeacherMapRow } from '@ab/catalog';
import { Injectable, NotFoundException } from '@nestjs/common';
import { readDiscovery } from './discovery';
import { GoogleData } from '@/modules/platform/google-sync/google-data';
import { GoogleRuntime } from '@/modules/platform/google-sync/google-runtime';
import { GoogleMapQueries } from './google-map.queries';
import { studentView, teacherView } from './google-map.mapper';

/** Teacher ↔ calendar and student ↔ folder mappings: discovery suggests, confirmed ones apply. */
@Injectable()
export class GoogleMapService {
  constructor(
    private readonly map: GoogleMapQueries,
    private readonly data: GoogleData,
    private readonly run: GoogleRuntime,
  ) {}

  private async discovery() {
    return readDiscovery((await this.data.account.get()).discovery);
  }

  async teachers(): Promise<GoogleTeacherMapRow[]> {
    const [rows, d] = await Promise.all([this.map.teachers(), this.discovery()]);
    return rows.map((t) => teacherView(t, d?.calendars ?? []));
  }

  async setTeacher(input: {
    teacherId: string;
    calendarId: string | null;
    actorId: string;
  }): Promise<void> {
    const { teacherId, calendarId, actorId } = input;
    await this.assertTeacher(teacherId);
    const calendar = calendarId
      ? { id: calendarId, name: await this.calendarName(calendarId) }
      : null;
    await this.map.setTeacher({ teacherId, calendar, actorId });
    await this.run.audit.record({
      actorId,
      entity: 'google_teacher_calendars',
      entityId: teacherId,
      action: calendarId ? 'confirm' : 'remove',
      before: null,
      after: { calendar_id: calendarId },
    });
    if (calendarId) await this.data.items.requeue('teacher_unmapped');
    void this.run.job.kick();
  }

  async students(q: string): Promise<GoogleStudentMapRow[]> {
    const [rows, d] = await Promise.all([this.map.students(q), this.discovery()]);
    return rows.map((r) => studentView(r, d?.students ?? []));
  }

  async setStudent(input: {
    studentId: string;
    files: GoogleStudentMapInput | null;
    actorId: string;
  }): Promise<GoogleStudentMapRow> {
    const { studentId, files, actorId } = input;
    if (!(await this.map.student(studentId))) throw new NotFoundException();
    await this.map.setStudent({ studentId, files, actorId });
    await this.run.audit.record({
      actorId,
      entity: 'google_student_files',
      entityId: studentId,
      action: files ? 'confirm' : 'remove',
      before: null,
      after: files ? { ...files } : null,
    });
    if (files) await this.data.items.requeue('student_unmapped');
    void this.run.job.kick();
    return this.studentRow(studentId);
  }

  private async assertTeacher(teacherId: string): Promise<void> {
    if (!(await this.map.teachers()).some((t) => t.id === teacherId)) throw new NotFoundException();
  }

  private async calendarName(calendarId: string): Promise<string | null> {
    const found = (await this.discovery())?.calendars.find((c) => c.id === calendarId);
    return found?.name ?? null;
  }

  private async studentRow(studentId: string): Promise<GoogleStudentMapRow> {
    const row = await this.map.student(studentId);
    if (!row) throw new NotFoundException();
    return studentView(row, (await this.discovery())?.students ?? []);
  }
}
