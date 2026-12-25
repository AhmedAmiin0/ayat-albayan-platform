import { Inject, Injectable } from '@nestjs/common';
import { DB, type Db } from '@/common/db/db.module';
import { maybe, rows } from '@/common/db/errors';
import type { GuardianPhones } from './marketing-routes.types';

/** A person holds a handful of numbers; a read never asks for more. */
const MAX_PHONES = 50;

/** Whose phones a marketing route acts on; numbers never leave the server. */
@Injectable()
export class MarketingPeopleRepo {
  constructor(@Inject(DB) private readonly db: Db) {}

  /** Every WhatsApp phone of a contact (contact_identities). */
  async contactPhones(contactId: string): Promise<string[]> {
    const found = rows(
      await this.db
        .from('contact_identities')
        .select('external_id')
        .eq('contact_id', contactId)
        .eq('channel', 'whatsapp')
        .limit(MAX_PHONES),
    );
    return found.map((r) => r.external_id);
  }

  /** The guardian of this login and its own phones (not a student's own number); null: none. */
  async guardianOf(profileId: string): Promise<GuardianPhones | null> {
    const found = maybe(
      await this.db
        .from('guardians')
        .select('id, phones:guardian_phones(phone_e164, student_id)')
        .eq('profile_id', profileId)
        .limit(MAX_PHONES, { referencedTable: 'guardian_phones' })
        .maybeSingle(),
    );
    if (found === null) return null;
    const own = found.phones.filter((p) => p.student_id === null).map((p) => p.phone_e164);
    return { id: found.id, phones: own };
  }
}
