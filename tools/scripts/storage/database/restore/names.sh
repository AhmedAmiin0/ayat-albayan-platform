#!/usr/bin/env bash
# Opens the names of the saved keys, never a value (docs/backups.md). The weekly test gets a list
# that vault-names.sh locked for its run alone. A person has the vault's own file, which only his
# key opens; its values stay in the pipe.
# In: WORK with the key of key.sh, or KEY, the owner's key file · LOCKED, the folder with
#     <copy>.names.age or with <copy>.vault.age.
# File: $WORK/names.txt, one name a line, for needs.sh.
source "$(dirname "${BASH_SOURCE[0]}")/common.sh"
shopt -s nullglob

names="$WORK/names.txt"
found=("${LOCKED:?the folder with the locked names}"/*.names.age "$LOCKED"/*.vault.age)
[ "${#found[@]}" = 1 ] || fail "there must be exactly one list of the names of the saved keys"

names_of_test() { age -d -i "$WORK/key.txt" -o "$names" "$1" >> "$errors" 2>&1; }
names_of_vault() {
  [ -s "${KEY:-}" ] || fail "KEY must be the file that opens the saved keys"
  age -d -i "$KEY" "$1" 2>> "$errors" | jq -r '.[].name // empty' > "$names" 2>> "$errors"
}
opens=names_of_vault
[[ "${found[0]}" != *.names.age ]] || opens=names_of_test
"$opens" "${found[0]}" || fail "this key does not open the names of the saved keys ($(why))"
[ -s "$names" ] || fail "the list of the names of the saved keys is empty"
echo "the names of the saved keys are open"
