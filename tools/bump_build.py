"""Give the site a new BUILD so the iPad offers "Update now" and loads fresh files.

Changes, all to the same value:
  - the BUILD line in index.html
  - every ?v=... on the css/ and js/ links in index.html
  - "build" in version.json

Usage (from the repo folder):
  python3 tools/bump_build.py               today's date (Japan time) + the next letter, e.g. 2026-12-06b
  python3 tools/bump_build.py 2026-12-07a   exactly this value

Run it after every change to index.html, css/ or js/. A pack-only change doesn't need it:
bump that pack's "version" in packs.json instead.
"""
import datetime, json, re, sys
from pathlib import Path
from zoneinfo import ZoneInfo

root = Path(__file__).resolve().parent.parent
index = root / 'index.html'
html = index.read_text(encoding='utf-8')
m = re.search(r"const BUILD = '([^']+)';", html)
if not m:
    sys.exit('BUILD line not found in index.html')
old = m.group(1)

if len(sys.argv) > 1:
    new = sys.argv[1]
else:
    today = datetime.datetime.now(ZoneInfo('Asia/Tokyo')).strftime('%Y-%m-%d')
    suf = old[len(today):] if old.startswith(today) else ''
    if suf.isalpha():
        # a … z, then za … zz, then zza …: always sorts after the last one, never reuses an old ?v= value
        new = today + (suf[:-1] + chr(ord(suf[-1]) + 1) if suf[-1] != 'z' else suf + 'a')
    else:
        new = today + 'a'
if new == old:
    sys.exit('BUILD is already ' + new)

html = html.replace(m.group(0), f"const BUILD = '{new}';", 1)
html, n = re.subn(r'\?v=' + re.escape(old) + r'"', f'?v={new}"', html)
index.write_text(html, encoding='utf-8')
(root / 'version.json').write_text(json.dumps({'build': new}) + '\n', encoding='utf-8')
print(f'BUILD {old} -> {new} ({n} file links updated, version.json updated)')
