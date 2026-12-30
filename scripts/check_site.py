"""Static checks for the demo site: local links, asset paths and data-v fields."""
import html
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = ROOT / "site"
results_path = SITE / "assets" / "results.json"
results = json.loads(results_path.read_text()) if results_path.exists() else None

errors = []
for page in sorted(SITE.glob("*.html")):
    text = html.unescape(page.read_text())
    for ref in re.findall(r'(?:href|src)="([^"]+)"', text):
        if ref.startswith(("http://", "https://", "#", "data:", "mailto:")):
            continue
        target = SITE / ref.split("#")[0]
        if not target.exists():
            errors.append(f"{page.name}: missing local target {ref}")
    if results is None:
        continue
    for key in re.findall(r'data-v="([^"]+)"', text):
        cur = results
        ok = True
        for part in key.split("."):
            if isinstance(cur, dict) and part in cur:
                cur = cur[part]
            else:
                ok = False
                break
        if not ok:
            errors.append(f"{page.name}: missing data path {key}")
    for key in re.findall(r'data-split-pill="([^"]+)"', text):
        cur = results
        for part in key.split("."):
            cur = cur.get(part) if isinstance(cur, dict) else None
        if not isinstance(cur, dict) or "solved" not in cur:
            errors.append(f"{page.name}: missing split-pill path {key}")

if not results_path.exists():
    errors.append("site/assets/results.json missing")
if errors:
    print("\n".join(errors))
    sys.exit(1)
print("site checks passed:", len(list(SITE.glob("*.html"))), "pages")
