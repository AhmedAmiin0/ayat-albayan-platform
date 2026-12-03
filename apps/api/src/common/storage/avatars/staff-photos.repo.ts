import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import type { AvatarSlot } from './avatar-writer';
import { profileSlot, teacherSlot } from './photo-slots.repo';

/** The staff photo reads and slots; StaffPhotos and StaffPhotoAdmin answer their errors. */
@Injectable()
export class StaffPhotosRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  teacherPhotos(ids: string[]) {
    return this.db
      .from('teachers')
      .select('id, avatar_path, profile:profiles!teachers_profile_id_fkey(avatar_path)')
      .in('id', ids);
  }

  profilePhotos(ids: string[]) {
    return this.db.from('profiles').select('id, avatar_path, role').in('id', ids);
  }

  recordPhotosOfLogins(ids: string[]) {
    return this.db
      .from('teachers')
      .select('profile_id, avatar_path')
      .in('profile_id', ids)
      .not('avatar_path', 'is', null);
  }

  teacherLogin(teacherId: string) {
    return this.db.from('teachers').select('profile_id').eq('id', teacherId).maybeSingle();
  }

  profileRole(profileId: string) {
    return this.db.from('profiles').select('role').eq('id', profileId).maybeSingle();
  }

  profileSlot(profileId: string): AvatarSlot {
    return profileSlot(this.db, profileId);
  }

  teacherSlot(teacherId: string): AvatarSlot {
    return teacherSlot(this.db, teacherId);
  }
}
