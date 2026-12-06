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
    if old.startswith(today) and len(old) == len(today) + 1 and old[-1].isalpha() and old[-1] != 'z':
        new = today + chr(ord(old[-1]) + 1)
    else:
        new = today + 'a'
if new == old:
    sys.exit('BUILD is already ' + new)

html = html.replace(m.group(0), f"const BUILD = '{new}';", 1)
html, n = re.subn(r'\?v=' + re.escape(old) + r'"', f'?v={new}"', html)
index.write_text(html, encoding='utf-8')
(root / 'version.json').write_text(json.dumps({'build': new}) + '\n', encoding='utf-8')
print(f'BUILD {old} -> {new} ({n} file links updated, version.json updated)')
