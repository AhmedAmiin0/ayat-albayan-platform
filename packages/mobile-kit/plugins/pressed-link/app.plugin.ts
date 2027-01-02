import { type ConfigPlugin, withMainActivity } from 'expo/config-plugins';

// Expo config plugin of both apps (native: needs a new store build), docs/72 Part 6. Android ends
// an app's process in the background and keeps its task in Recents. The next start re-creates
// MainActivity from the intent its task was made with and hands the new one to onNewIntent in the
// same step, which Expo's delegate ignores until expo-updates has loaded the app. So:
// - a pressed link becomes the activity's intent at once: getInitialURL reads it from there, and
//   with the script already running React's own event opens it, as before;
// - the link an activity was first made with is dropped when Android re-creates the activity
//   (savedInstanceState) or starts it from Recents, before any listener reads it;
// - a script that restarts after the reader touched the app (a change of language, an update)
//   starts without the link. Untouched, it keeps it: the app itself restarts the script on a first
//   start whose writing direction was wrong, before the link was shown.

const MARK = '// plugins/pressed-link (docs/72 Part 6)';
const IMPORT = 'import android.content.Intent\n';
const CLASS_OPEN = /(class MainActivity : ReactActivity\(\) \{\n)/;
const ON_CREATE = /(override fun onCreate\(savedInstanceState: Bundle\?\)\s*\{\s*\n)(\s*)/;
const SUPER_CREATE = /( *)super\.onCreate\(null\)\n/;
const SUPER_NEW_INTENT = '    super.onNewIntent(intent)\n';

const ON_NEW_INTENT = `  override fun onNewIntent(intent: Intent) {
${SUPER_NEW_INTENT}  }

`;

const MEMBERS = `  ${MARK}
  @Volatile private var abTouched = false
  private val abBeforeReload: () -> Unit = { if (abTouched && abIsLink(intent)) abForgetLink() }

  private fun abIsLink(intent: Intent): Boolean =
    intent.action == Intent.ACTION_VIEW && intent.data != null

  private fun abForgetLink() {
    intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setPackage(packageName)
  }

  private fun abDropOldLink(savedInstanceState: Bundle?) {
    val fromHistory = (intent.flags and Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0
    if (abIsLink(intent) && (savedInstanceState != null || fromHistory)) abForgetLink()
  }

  private fun abKeepLink(intent: Intent) {
    if (!abIsLink(intent)) return
    abTouched = false
    setIntent(intent)
  }

  override fun onUserInteraction() {
    super.onUserInteraction()
    abTouched = true
  }

  override fun onDestroy() {
    reactHost?.removeBeforeDestroyListener(abBeforeReload)
    super.onDestroy()
  }

`;

const fits = (source: string): boolean =>
  [CLASS_OPEN, ON_CREATE, SUPER_CREATE].every((part) => part.test(source));

/** The staff app's share-intent plugin may have written onNewIntent already. */
const withOnNewIntent = (source: string): string =>
  source.includes('fun onNewIntent(') ? source : source.replace(CLASS_OPEN, `$1${ON_NEW_INTENT}`);

/** MainActivity.kt with the link kept in onNewIntent, and dropped where it is old. */
export function addPressedLink(source: string): string {
  if (source.includes(MARK)) return source;
  const ready = withOnNewIntent(source);
  if (!fits(ready) || !ready.includes(SUPER_NEW_INTENT)) {
    throw new Error('pressed-link: MainActivity has no onCreate, onNewIntent or class it knows');
  }
  const imported = ready.includes(IMPORT)
    ? ready
    : ready.replace(/^(package [^\n]+\n)/, `$1\n${IMPORT}`);
  return imported
    .replace(SUPER_NEW_INTENT, `    abKeepLink(intent)\n${SUPER_NEW_INTENT}`)
    .replace(SUPER_CREATE, '$&$1reactHost?.addBeforeDestroyListener(abBeforeReload)\n')
    .replace(ON_CREATE, '$1$2abDropOldLink(savedInstanceState)\n$2')
    .replace(CLASS_OPEN, `$1${MEMBERS}`);
}

/** The plugin. One self-contained file: Expo compiles a .ts plugin, not the modules it imports. */
const withPressedLink: ConfigPlugin = (config) =>
  withMainActivity(config, (cfg) => {
    if (cfg.modResults.language !== 'kt') {
      throw new Error('pressed-link: MainActivity is not Kotlin');
    }
    cfg.modResults.contents = addPressedLink(cfg.modResults.contents);
    return cfg;
  });

export default withPressedLink;
