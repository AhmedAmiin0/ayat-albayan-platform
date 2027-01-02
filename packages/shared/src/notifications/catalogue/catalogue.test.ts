import { describe, expect, it } from 'vitest';
import ar from '../../../i18n/ar.json' with { type: 'json' };
import en from '../../../i18n/en.json' with { type: 'json' };
import { ALL_PUSH_KINDS } from '@ab/catalog';
import { TEMPLATE_KEYS } from '../../messaging/templates/templates';
import { SETTING_DEFAULTS } from '@ab/settings';
import { NOTIFICATION_CATALOGUE, NOTIFICATION_KEYS, notificationEntry } from './catalogue';

// Catalogue drift (docs/23 §4): a producer added without a catalogue row would be ungoverned.

describe('NOTIFICATION_CATALOGUE is complete', () => {
  it('every template a producer may queue (TEMPLATE_KEYS) belongs to at least one row', () => {
    const covered = new Set(NOTIFICATION_CATALOGUE.flatMap((e) => [...e.templates]));
    expect(TEMPLATE_KEYS.filter((k) => !covered.has(k))).toEqual([]);
  });

  it('every push_kind has exactly one bell / push row', () => {
    for (const kind of ALL_PUSH_KINDS) {
      const rows = NOTIFICATION_CATALOGUE.filter((e) => 'pushKind' in e && e.pushKind === kind);
      expect(
        rows.map((r) => r.key),
        kind,
      ).toEqual([kind]);
    }
  });

  it('keys are unique and look up their own row', () => {
    expect(new Set(NOTIFICATION_KEYS).size).toBe(NOTIFICATION_KEYS.length);
    expect(notificationEntry('report_ready').essential).toBe(true);
  });

  it('every row has a name and a trigger in Arabic and English', () => {
    for (const key of NOTIFICATION_KEYS) {
      for (const bundle of [ar, en]) {
        const words: Record<string, { name: string; trigger: string }> =
          bundle.notificationCatalogue.entries;
        expect(words[key]?.name, key).toBeTruthy();
        expect(words[key]?.trigger, key).toBeTruthy();
      }
    }
  });
});

describe('NOTIFICATION_CATALOGUE matches today', () => {
  it('a row with its own switch defaults to what that setting does on a fresh install', () => {
    for (const e of NOTIFICATION_CATALOGUE) {
      if ('rowSwitch' in e)
        expect(e.rowSwitch.isOn(SETTING_DEFAULTS), e.key).toBe(e.defaults.enabled);
      else expect(e.defaults.enabled, e.key).toBe(e.key !== 'package_renewal');
    }
  });

  it('the package renewal goes to the family on WhatsApp and is off until an admin turns it on', () => {
    const entry = notificationEntry('package_renewal');
    expect(entry).toMatchObject({
      audience: 'guardian',
      channels: ['whatsapp'],
      templates: ['academy_package_renewal_link_v1', 'package_finished'],
      automatic: true,
      manual: false,
      locked: false,
      defaults: { enabled: false },
    });
    expect(entry.rowSwitch).toBeUndefined();
    expect(entry.timing).toBeUndefined();
  });

  it('automatic = the sender’s AUTOMATIC_KEYS rows (reminders, join link, follow-ups, renewal, rating)', () => {
    const auto = NOTIFICATION_CATALOGUE.filter((e) => e.automatic).map((e) => e.key);
    expect(auto).toEqual([
      'lesson_reminder',
      'lesson_reminder_24h',
      'teacher_lesson_reminder',
      'lesson_join_link',
      'renewal_due',
      'follow_up_slots',
      'lesson_rating',
      'package_renewal',
    ]);
  });

  it('essential = booking confirmations and the report PDF; locked = the failed-send alert only', () => {
    expect(NOTIFICATION_CATALOGUE.filter((e) => e.essential).map((e) => e.key)).toEqual([
      'booking_confirmation',
      'report_ready',
    ]);
    expect(NOTIFICATION_CATALOGUE.filter((e) => e.locked).map((e) => e.key)).toEqual([
      'reminder_failed',
    ]);
  });

  it('a chat message reaches its teacher, the family and the assistant (owner 2026-11-16)', () => {
    expect(notificationEntry('channel_message')).toMatchObject({
      audience: 'teacher',
      alsoTo: ['guardian', 'staff'],
      channels: ['bell', 'push'],
    });
  });

  it('a staff app update reaches staff and teachers alike, bell + push, on by default', () => {
    expect(notificationEntry('app_update_required')).toMatchObject({
      audience: 'staff',
      alsoTo: ['teacher'],
      channels: ['bell', 'push'],
      pushKind: 'app_update_required',
      defaults: { enabled: true },
    });
  });

  it('hand sends are WhatsApp only and never automatic; staff rows never use WhatsApp', () => {
    for (const e of NOTIFICATION_CATALOGUE) {
      if (e.manual) expect([e.automatic, [...e.channels]], e.key).toEqual([false, ['whatsapp']]);
      if (e.audience === 'staff') expect(e.channels, e.key).not.toContain('whatsapp');
    }
  });
});
