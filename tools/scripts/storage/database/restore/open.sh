#!/usr/bin/env bash
# Opens the copy of one night and looks whether it can bring the academy back (docs/backups.md).
# In: WORK · COPY, the folder with ayat-db-<UTC time>.dump.age and its .sha256 · KEY, the private
# half that opens it, outside WORK (without: the one key.sh made) · PG_BIN.
# Files: $WORK/copy.dump, $WORK/contents.txt, what stands in it, and $WORK/copied-at.txt, when it
# was made.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
shopt -s nullglob

[[ "$(realpath -m -- "${KEY:-/}")" != "$(realpath -m -- "$WORK")"/* ]] ||
  fail "KEY must stand outside WORK: clean.sh removes that folder with the key in it"

found=("${COPY:?the folder with the locked copy}"/*.dump.age)
locked="${found[0]:-}"
name="$(basename "$locked" .dump.age)"
[[ "${#found[@]}" -eq 1 && "$name" =~ ^ayat-db-[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{4}Z$ ]] ||
  fail "there must be exactly one copy to open, named ayat-db-<UTC time>.dump.age"

expected="$(cat "$locked.sha256" 2>> "$errors")" || fail "the copy came without its checksum"
actual="$(cd "$COPY" && sha256sum "$name.dump.age" 2>> "$errors")" || actual=failed
[ "$actual" = "$expected" ] || fail "the checksum of the copy does not fit: fetch it again"

age -d -i "${KEY:-$WORK/key.txt}" -o "$copy" "$locked" >> "$errors" 2>&1 ||
  fail "this key does not open the copy ($(why))"
"$PG_BIN/pg_restore" -l "$copy" > "$contents" 2>> "$errors" ||
  fail "the opened copy cannot be read ($(why))"
sed -E 's/^ayat-db-(.{13})(..)Z$/\1:\2:00Z/' <<< "$name" > "$WORK/copied-at.txt"

# Without these a restore ends in a database that looks right and is not.
[ -n "$(entries 'TABLE DATA supabase_migrations schema_migrations ')" ] ||
  fail "this copy has no list of migrations: nobody can tell which tables it fits. Take another"
[ -n "$(entries 'TABLE DATA auth users ')" ] ||
  fail "this copy has no logins: nobody could sign in. Take another"
[ -n "$(entries 'ACL ')" ] ||
  fail "this copy has no rights: closed functions would stand open. Take another"
[ -n "$(entries 'SCHEMA - wa_import ')" ] ||
  echo "::warning::this copy has no schema wa_import: no migration makes it (docs/backups.md)"

echo "$name is open: $(entries '' | wc -l) entries"
