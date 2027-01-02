import { describe, expectTypeOf, it } from 'vitest';
import type {
  AcademySettings,
  CamelKey,
  CrmSettingKey,
  CustomConfigUpsert,
  CustomConfigView,
  FeedbackMode,
  GoogleSyncMode,
  HrSwitchKey,
  IntegrationKey,
  IntegrationSecretKey,
  JoinWindowConfig,
  JsonDef,
  PublicConfig,
  PublicSettingKey,
  PublicSettings,
  SettingDef,
  SettingField,
  SettingKey,
  SettingMeta,
  SettingsMetaResponse,
  SettingsSectionId,
  SettingsUpdate,
  SettingValue,
  ShapeField,
} from '..';

describe('@ab/shared settings, custom config, integrations and google types', () => {
  it('the settings types keep their shape', () => {
    expectTypeOf<SettingKey>().toEqualTypeOf<keyof AcademySettings>();
    expectTypeOf<SettingField>().toEqualTypeOf<keyof SettingsUpdate>();
    expectTypeOf<FeedbackMode>().toEqualTypeOf<'buttons' | 'link'>();
    expectTypeOf<CamelKey<'reminder_24h_enabled'>>().toEqualTypeOf<'reminder24hEnabled'>();
    expectTypeOf<SettingValue<{ type: 'int'; nullable: true }>>().toEqualTypeOf<number | null>();
    expectTypeOf<SettingDef['type']>().toEqualTypeOf<
      'int' | 'bool' | 'string' | 'e164' | 'tz' | 'currency' | 'int_list' | 'enum' | 'json'
    >();
    expectTypeOf<JsonDef['shape']>().toEqualTypeOf<readonly ShapeField[]>();
    expectTypeOf<SettingsSectionId>().toEqualTypeOf<
      | 'messaging'
      | 'schedule'
      | 'classroom'
      | 'reports'
      | 'accounts'
      | 'uploads'
      | 'academy'
      | 'sales'
      | 'appearance'
    >();
    expectTypeOf<JoinWindowConfig>().toEqualTypeOf<{
      opensBeforeMin: number;
      closesAfterMin: number;
    }>();
  });

  it('the public and custom-config types keep their shape', () => {
    expectTypeOf<PublicSettingKey>().toEqualTypeOf<
      | 'academy_contact'
      | 'academy_whatsapp_e164'
      | 'join_closes_after_min'
      | 'join_opens_before_min'
      | 'lesson_confirmation_required'
      | 'makeup_window_days'
      | 'meeting_link_auto'
      | 'meetings_in_app'
      | 'recording_consent_notice'
      | 'upload_max_mb'
      | 'teacher_chats_enabled'
      | 'teacher_student_messages_enabled'
      | 'teacher_earnings_enabled'
      | 'teacher_statements_enabled'
      | 'teacher_feedback_enabled'
      | 'family_chat_enabled'
      | 'family_meetings_in_app'
      | 'maintenance_mode'
      | 'teacher_student_chat_mode'
      | 'classroom_mushaf_enabled'
      | 'app_min_build_staff'
      | 'app_min_build_family'
      | 'classroom_books_enabled'
      | 'books_max_mb'
      | CrmSettingKey
      | HrSwitchKey
      | 'classroom_video_enabled'
      | 'classroom_phone_share_enabled'
      | 'classroom_phone_board_enabled'
    >();
    expectTypeOf<PublicSettings>().toEqualTypeOf<Pick<AcademySettings, PublicSettingKey>>();
    expectTypeOf<keyof PublicConfig>().toEqualTypeOf<PublicSettingKey | 'custom'>();
    expectTypeOf<keyof CustomConfigView>().toEqualTypeOf<
      'key' | 'value' | 'description' | 'isPublic' | 'updatedAt' | 'updatedBy'
    >();
    expectTypeOf<CustomConfigUpsert['isPublic']>().toEqualTypeOf<boolean>();
  });

  it('the settings meta types describe GET /config/meta', () => {
    expectTypeOf<SettingMeta>().toEqualTypeOf<{
      updatedAt: string;
      updatedBy: string | null;
      updatedByName: string | null;
    }>();
    expectTypeOf<SettingsMetaResponse['meta']>().toEqualTypeOf<Record<string, SettingMeta>>();
  });

  it('the integrations and google types are still exported', () => {
    expectTypeOf<IntegrationKey>().toBeString();
    expectTypeOf<IntegrationSecretKey>().toExtend<IntegrationKey>();
    expectTypeOf<GoogleSyncMode>().toBeString();
  });
});
