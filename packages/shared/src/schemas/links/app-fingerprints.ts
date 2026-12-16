import { z } from 'zod';
import { certFingerprint, linkApp } from './link-audiences.schemas';

/** The Android package of each app (app.json android.package). */
export const ANDROID_PACKAGES = z.record(linkApp, z.string()).readonly().decode({
  family: 'com.ayatalbayan.family',
  staff: 'com.ayatalbayan.admin',
});

/**
 * Play Console › App signing (docs/72 Part 6), public values: the app signing keys, then the
 * upload key, so sideloaded upload-signed builds verify too.
 */
export const APP_FINGERPRINTS = z
  .record(linkApp, z.array(certFingerprint))
  .readonly()
  .decode({
    family: [
      '5E:A0:C0:14:F5:4E:CD:0A:51:53:B6:72:1A:ED:06:42:7E:9D:80:82:74:7B:85:F1:60:0E:96:63:D8:6E:65:1F',
      '26:03:22:38:75:6B:A6:0A:7B:38:9F:E4:78:9D:4B:D7:86:45:66:62:87:8B:C9:7F:1B:48:9D:A1:A2:41:A5:E9',
      'C9:2C:A3:B1:2F:E2:2D:FE:C2:03:82:66:93:93:DF:19:51:C1:0E:CC:D5:A4:B9:D0:0D:1C:45:36:50:E6:C2:D9',
      '0E:B2:3F:5C:FF:81:BE:6B:EF:44:59:1A:8D:3C:AE:A4:F6:AC:CE:98:FD:DF:EA:AC:82:98:DB:E4:C2:62:EF:DF',
    ],
    staff: [
      '3B:7F:42:27:FC:FA:98:B1:21:8E:05:1B:71:32:26:66:A2:6B:1A:B1:0F:7B:B4:47:F8:36:38:08:83:DF:11:2A',
      '68:B7:E2:8D:68:5F:C2:2F:FA:72:C4:17:B2:C5:B1:91:71:AB:FA:7F:68:03:47:68:59:FB:AA:09:B1:57:E2:20',
      'EF:1A:09:58:FE:D3:BE:D3:35:70:09:6D:2C:0A:E3:E7:47:E3:2F:DD:94:89:7A:92:B6:AA:60:96:C5:97:7E:2D',
      'C0:33:3A:40:25:A5:12:50:23:81:AB:0A:A9:87:9A:67:62:31:A9:06:07:84:60:86:92:8B:B6:A3:E0:CA:45:76',
    ],
  });
