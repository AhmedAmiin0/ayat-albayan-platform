#!/usr/bin/env bash
# Every screenshot of the run, small (432 px wide JPEG), base64 in 3000-character log lines
# («SHOT <name> <n> <data>»), and the texts of each saved view tree («UI <name> ...»), so the job
# log alone shows the run. The full-size files stay in the artifact.
set -uo pipefail
dir="${1:-$SHOTS}"
find "$dir" -name '*.png' | sort | while read -r f; do
  name=$(realpath --relative-to="$dir" "$f" | tr '/' '_' | sed 's/\.png$//')
  ffmpeg -v error -i "$f" -vf scale=432:-2 -q:v 9 -f image2pipe -c:v mjpeg - | base64 -w 3000 \
    | awk -v n="$name" '{ print "SHOT " n " " NR " " $0 }'
done
find "$dir" -name '*.ui.xml' | sort | while read -r f; do
  python3 - "$f" <<'PY'
import sys, xml.etree.ElementTree as ET
path = sys.argv[1]
name = path.rsplit('/', 1)[-1].removesuffix('.ui.xml')
try:
    nodes = ET.parse(path).iter('node')
except ET.ParseError:
    nodes = []
for n in nodes:
    label = n.get('text') or n.get('content-desc')
    if label:
        print('UI', name, n.get('bounds'), n.get('resource-id') or '-', label.replace('\n', ' ')[:120])
PY
done
# What the app logged as an error, and each capture check's numbers.
find "$dir" -name '*.logcat.txt' -o -name 'logcat.txt' | sort | while read -r f; do
  grep -E ' [EWF] |ReactNativeJS|Observe' "$f" \
    | grep -vE 'chatty|SurfaceFlinger|hwcomposer|EGL_emulation|goldfish|Gralloc|ziparchive' | tail -250 | sed "s|^|LOGCAT $(basename "$f") |" | cut -c1-600
done
find "$dir" -maxdepth 1 -name '*.json' | sort | while read -r f; do
  echo "CAPTURE $(basename "$f" .json) $(tr -d '\n ' < "$f" | cut -c1-400)"
done
find "$dir" -name '*.applog.txt' | sort | while read -r f; do
  grep -E ' [IWEF] |rror|xception|Observe|ReactNativeJS' "$f" \
    | grep -vE 'convertRawProp|ViewManagerPropertyUpdater|enqueue runnable' | tail -300 | sed "s|^|APPLOG $(basename "$f") |" | cut -c1-700
done
