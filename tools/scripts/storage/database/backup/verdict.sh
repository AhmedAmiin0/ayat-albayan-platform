#!/usr/bin/env bash
# db-backup.yml, step «Say what needs a person» (docs/backups.md): the last job of a night with a
# new dump, and of a start that made none although the last copy is too old. It says everything
# first and ends red once, because GitHub writes one mail for a run.
# In: ACTION, what the plan decided: dump|refill|none; MB, size of the live database; OTHER_MB,
#     typed in by a person: the other databases of the same account; WEEK_MB and WEEK_HOURS, the
#     size about a week ago and how many hours ago that was; LATE and KEPT = true|false. An empty
#     number means that nobody knows it.
set -euo pipefail

readonly LIMIT_MB=300 FREE_PLAN_MB=500 GROWTH_MB_A_DAY=3 LATE_HOURS=30
red=0

red_line() { echo "::error::$1 (docs/backups.md)"; }
needs_a_person() { red_line "$1"; red=1; }
is_size() { [[ "${1:-}" =~ ^[1-9][0-9]{0,5}$ ]]; }
has_no_dump() { [[ "${ACTION:-}" =~ ^(none|refill)$ ]]; }
is_typed() { [[ "${1:-}" =~ ^[0-9]{1,6}$ ]]; }

check_wait() {
  [ "${LATE:-}" != "true" ] || needs_a_person "more than $LATE_HOURS hours passed without a new \
copy, and the last tries to make one failed: repair the red step of those runs, then start the \
workflow by hand"
}

check_copy() {
  [ "${KEPT:-}" = "true" ] || needs_a_person "no store has the new copy: open the red steps of the \
job «dump» and repair what they name; a later start makes a new copy by itself"
  [ "${LATE:-}" != "true" ] || needs_a_person "more than $LATE_HOURS hours passed without a copy: \
look at the runs of the last two days for the one that failed or never started"
}

check_account() {
  local other=0
  ! is_typed "$OTHER_MB" || other="$OTHER_MB"
  # 10# keeps a typed 0130 from being read as an octal number.
  local all=$((MB + 10#$other))
  echo "size: $MB MB, with the other databases of the account $all MB; limit $LIMIT_MB MB"
  [ "$all" -le "$LIMIT_MB" ] || needs_a_person "the databases of the account hold $all MB, above \
$LIMIT_MB MB: the Free plan turns them read-only past $FREE_PLAN_MB MB; clean up old data or move \
to a paid plan"
}

check_growth() {
  if ! is_size "${WEEK_MB:-}" || ! is_size "${WEEK_HOURS:-}"; then
    echo "growth: unknown, no size from about a week ago"
    return
  fi
  local more=$((MB - WEEK_MB))
  echo "growth: $more MB in $WEEK_HOURS hours; limit $GROWTH_MB_A_DAY MB a day"
  [ $((more * 24)) -le $((GROWTH_MB_A_DAY * WEEK_HOURS)) ] || needs_a_person "the database grew by \
$more MB in $WEEK_HOURS hours, more than $GROWTH_MB_A_DAY MB a day: find the table that grows"
}

if has_no_dump; then check_wait; exit "$red"; fi

check_copy
# A space typed before or after the number must not hide the other databases from the limit.
OTHER_MB="${OTHER_MB:-}"
OTHER_MB="${OTHER_MB//[[:space:]]/}"
is_typed "$OTHER_MB" || red_line "the size of the account's other databases is not known: type \
it in MB (Supabase, page Usage) into the variable DB_OTHER_PROJECTS_MB, 0 when the live database \
is alone in its account"
if is_size "${MB:-}"; then
  check_account
  check_growth
else
  echo "::warning::the size of the database is not known tonight (docs/backups.md)"
fi
exit "$red"
