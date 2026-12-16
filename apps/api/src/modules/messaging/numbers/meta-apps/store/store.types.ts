import type { Database } from '@ab/db';
import type { MetaAppSecretName, NumberSecretName } from '@ab/shared';
import type { NumberRow } from '@/modules/messaging/numbers/numbers.repo';

export type MetaAppRow = Database['public']['Tables']['wa_meta_apps']['Row'];
export type MetaAppInsert = Database['public']['Tables']['wa_meta_apps']['Insert'];
export type MetaAppPatch = Database['public']['Tables']['wa_meta_apps']['Update'];

/** Secret name → value (read) or → when it was set (status). Holds secrets after a read. */
export type MetaAppSecrets = Partial<Record<MetaAppSecretName, string>>;
/** App id → secret name → when it was set (no values). */
export type MetaAppSecretStatus = ReadonlyMap<string, MetaAppSecrets>;

/** What a linked number reads from its enabled app. Holds secrets: never log or return it. */
export interface LinkedApp {
  app_id: string;
  api_version: string;
  secrets: MetaAppSecrets;
}
/** Enabled app id → its settings. */
export type LinkedApps = ReadonlyMap<string, LinkedApp>;

/** A number as the apps admin, the check and the expiry job see it. */
export type NumberLink = Pick<
  NumberRow,
  'id' | 'label' | 'enabled' | 'phone_number_id' | 'meta_app_id'
>;

/** A number's row with its own Vault secrets, before or after its app is applied. */
export interface LinkSource {
  row: NumberRow;
  secrets: Partial<Record<NumberSecretName, string>>;
  /** The linked app's Graph version; absent = WA_API_VERSION. */
  version?: string;
  /** The linked app's webhook verify token. */
  verifyToken?: string;
}
