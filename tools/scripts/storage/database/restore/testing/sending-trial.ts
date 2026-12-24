// A database that is asked six times what could go out: before, after switching off, after doing
// so again, after the switches are back, after that again, and with the worker let go.
const KEPT = 'kept|40 7 3';
const BEFORE = 'values|aa bb cc';
const lines = (...parts: readonly string[]): string => `${parts.join('\n')}\n`;

const before = lines(KEPT, BEFORE, 'ready|9', 'switches|none', 'lease|free');
const off = lines(KEPT, 'values|dd ee ff', 'ready|0', 'switches|0', 'lease|held');
const back = lines(KEPT, BEFORE, 'ready|2', 'switches|0', 'lease|held');
const end = lines(KEPT, BEFORE, 'ready|2', 'switches|0', 'lease|free');
const remembered = lines('event|2', 'integration|5', 'message|5', 'setting|8', 'web_push|2');

export const GOOD: Readonly<Record<string, string>> = {
  'check-1.txt': before,
  'check-2.txt': off,
  'check-3.txt': off,
  'check-4.txt': back,
  'check-5.txt': back,
  'check-6.txt': end,
  'off-1.txt': remembered,
  'off-2.txt': remembered,
};

/** Notes the file each session ran, and answers with what the trial's folder holds for it. */
export const PSQL = `for file; do :; done
name=$(basename "$file" .sql); echo "$name" >> "$TRIAL/steps"
n=$(grep -cx "$name" "$TRIAL/steps")
case "$name" in
sending-check) cat "$TRIAL/check-$n.txt" ;;
sending-off) cat "$TRIAL/off-$n.txt" ;;
esac`;
