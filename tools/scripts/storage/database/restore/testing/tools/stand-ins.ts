// Stand-ins for the programs of tools.sh that would reach the network or change the machine.

// sudo runs what it is given, but nothing here may touch the machine: both write into the trial.
export const SUDO = `case "$1 $2" in
"tee "*) cat > "$TRIAL/source" ;;
"install -m") mkdir "$TRIAL/installed" && cp "$4" "$5" "$TRIAL/installed" ;;
esac`;
export const VERSION = 'echo "pg_dump (PostgreSQL) 17.11 (Ubuntu 17.11-1.pgdg24.04+1)"';

/** curl: `-o <file>` gets a release file with the two programs in it. */
export const RELEASE = `while [ "$1" != -o ]; do shift; done
mkdir -p "$TRIAL/release/age"
for name in age age-keygen; do echo "new $name" > "$TRIAL/release/age/$name"; done
tar -czf "$2" -C "$TRIAL/release" age`;
