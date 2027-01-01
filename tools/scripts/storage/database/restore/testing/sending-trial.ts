// A database that is asked seven times what could go out: before, after switching off, after doing
// so again, with the worker let go, after the switches are back, after that again, and at the end.
const KEPT = 'kept|40 7 3';
const BEFORE = 'values|aa bb cc';
const lines = (...parts: readonly string[]): string => `${parts.join('\n')}\n`;

const before = lines(KEPT, BEFORE, 'ready|9', 'switches|none', 'lease|free');
const off = lines(KEPT, 'values|dd ee ff', 'ready|0', 'switches|0', 'lease|held');
const silent = lines(KEPT, 'values|dd ee ff', 'ready|0', 'switches|0', 'lease|free');
const back = lines(KEPT, BEFORE, 'ready|2', 'switches|0', 'lease|free');
const remembered = lines('event|2', 'integration|5', 'message|5', 'setting|8', 'web_push|2');

export const GOOD: Readonly<Record<string, string>> = {
  'check-1.txt': before,
  'check-2.txt': off,
  'check-3.txt': off,
  'check-4.txt': silent,
  'check-5.txt': back,
  'check-6.txt': back,
  'check-7.txt': back,
  'off-1.txt': remembered,
  'off-2.txt': remembered,
  'held-1.txt': lines('event|lesson.held|2', 'message|report_ready|4', 'message|renewal_due|1'),
  'held-2.txt': lines('event|lesson.held|2', 'message|renewal_due|1'),
  'held-3.txt': lines('message|renewal_due|1'),
};

/** Notes the file each session ran, and answers with what the trial's folder holds for it. */
export const PSQL = `for file; do :; done
name=$(basename "$file" .sql); echo "$name" >> "$TRIAL/steps"
n=$(grep -cx "$name" "$TRIAL/steps")
case "$name" in
sending-check) cat "$TRIAL/check-$n.txt" ;;
sending-off) cat "$TRIAL/off-$n.txt" ;;
sending-held) cat "$TRIAL/held-$n.txt" ;;
esac`;
