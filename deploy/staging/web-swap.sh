#!/bin/sh
# Swaps a new web build in: sh web-swap.sh <dir> (deploy-staging «Upload the web app» and «Upload
# the family web app», docs/09 «Web swap»). <dir>.new holds the new build; <dir> is the folder the
# host Caddy serves. A page opened before the deploy still asks for its own hashed chunks, so the
# live build's assets/ files that the new build lacks are carried into it, never over the new
# build's own. A carried file ages from the deploy that replaced its build and goes once KEEP_DAYS
# (7) old. <dir>/.own-assets lists a build's own files; a live build without one (swapped in before
# this script) counts all its files as its own. <dir>.old stays the complete previous build for the
# rollback.
set -eu
export LC_ALL=C
dir=$1
case $dir in /*) ;; *) dir=$PWD/$dir ;; esac
new=$dir.new
keep=${KEEP_DAYS:-7}
[ -d "$new" ] || { echo "web-swap.sh: $new missing"; exit 2; }
mkdir -p "$new/assets"
(cd "$new/assets" && find . -type f) | sort > "$new/.own-assets"

# link <list>: the listed live files into the new build as hard links, so a file kept by several
# build folders (web, web.old, the next build) is on disk once and nothing is copied. One process
# per list (GNU xargs and cp, as on the VPS): the carried set can reach thousands of files.
link() { (cd "$dir/assets" && xargs -d '\n' -r cp -l --parents -t "$new/assets" --) < "$1"; }

# stamp <list>: the files' age starts now (the build they belong to is being replaced).
stamp() { (cd "$new/assets" && xargs -d '\n' -r touch --) < "$1"; }

# Chained with &&: set -e does not apply inside a function run before ||. A carry that fails only
# warns, since the API has already rolled and this build must go live.
carry() {
  t=$(mktemp -d) &&
    (cd "$dir/assets" && find . -type f) | sort > "$t/live" &&
    { sort "$dir/.own-assets" 2> /dev/null || cat "$t/live"; } > "$t/own" &&
    (cd "$dir/assets" && find . -type f -mtime -"$keep") | sort > "$t/young" &&
    comm -12 "$t/live" "$t/own" | comm -23 - "$new/.own-assets" > "$t/leaving" &&
    comm -23 "$t/young" "$t/own" | comm -23 - "$new/.own-assets" > "$t/kept" &&
    link "$t/leaving" && stamp "$t/leaving" && link "$t/kept" &&
    echo "$dir: carried $(wc -l < "$t/leaving") replaced and $(wc -l < "$t/kept") older asset files"
  rc=$?
  rm -rf "$t"
  return "$rc"
}

[ ! -d "$dir/assets" ] || carry || echo "::warning::web-swap.sh: live assets not carried to $new"
chmod -R o+rX "$new"
# Two renames, so the served path stays a plain folder: for an instant between them it is missing.
rm -rf "$dir.old"
[ ! -d "$dir" ] || mv "$dir" "$dir.old"
mv "$new" "$dir"
