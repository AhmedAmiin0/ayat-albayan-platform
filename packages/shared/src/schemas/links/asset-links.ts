import { ANDROID_PACKAGES, APP_FINGERPRINTS } from './app-fingerprints';
import { LINK_AUDIENCES } from './link-audiences';
import type {
  AssetStatement,
  IntentFilter,
  LinkApp,
  LinkHost,
  LinkRow,
} from './link-audiences.schemas';
import { claimedRows } from './link-match';

const statementOf = (app: LinkApp): AssetStatement => ({
  relation: ['delegate_permission/common.handle_all_urls'],
  target: {
    namespace: 'android_app',
    package_name: ANDROID_PACKAGES[app],
    sha256_cert_fingerprints: [...APP_FINGERPRINTS[app]],
  },
});

const appOf = (row: LinkRow): LinkApp[] => (row.claimed && row.app ? [row.app] : []);

/** The Digital Asset Links statements a host serves: one per app that claims a path on it. */
export function assetStatementsOf(host: LinkHost): AssetStatement[] {
  const apps = LINK_AUDIENCES.filter((row) => row.host === host).flatMap(appOf);
  return [...new Set(apps)].map(statementOf);
}

/** The file body of /.well-known/assetlinks.json for a host. */
export const assetLinksJson = (host: LinkHost): string =>
  `${JSON.stringify(assetStatementsOf(host), null, 2)}\n`;

/** The app.json android.intentFilters an app must declare: one verified filter per claimed row. */
export const intentFiltersOf = (app: LinkApp): IntentFilter[] =>
  claimedRows(app).map((row) => ({
    action: 'VIEW',
    autoVerify: true,
    data: [{ scheme: 'https', host: row.host, pathPrefix: row.prefix }],
    category: ['BROWSABLE', 'DEFAULT'],
  }));
