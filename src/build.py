"""Build v3 as one self-contained HTML file (pictures and font inlined) for sharing as a link."""
import argparse, base64, json, re
from pathlib import Path
ROOT = Path(__file__).resolve().parent
LIB = ROOT / "pictures" if (ROOT / "pictures").is_dir() else ROOT.parent / "v2" / "question-assets"   # the picture library
FONT = ROOT / "assets" / "PublicSans-Roman-var.woff2"
OUT = ROOT / "dist" / "know-me-45.html"

def used_pictures():
    text = (ROOT / "content.js").read_text(encoding="utf-8")
    return sorted(set(re.findall(r'img: "([a-z]\d{2}[a-g]?)"', text)) | set(re.findall(r'"([a-z]\d{2})", "[A-Z]', text)))

def build(endpoint=None, owner=None, out=None):
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    pics = {}
    for pid in used_pictures():
        f = LIB / f"{pid}.webp"
        if not f.exists():
            raise SystemExit(f"Missing picture {f}")
        pics[f"question-assets/{pid}.webp"] = "data:image/webp;base64," + base64.b64encode(f.read_bytes()).decode()
    pics["305agentic-logo.svg"] = "data:image/svg+xml;base64," + base64.b64encode((ROOT / "assets" / "305agentic-logo.svg").read_text(encoding="utf-8").encode("utf-8")).decode()
    font = base64.b64encode(FONT.read_bytes()).decode()
    css = "@font-face{font-family:'Public Sans';src:url(data:font/woff2;base64," + font + ") format('woff2');font-weight:100 900;font-display:swap}\n" + (ROOT / "style.css").read_text(encoding="utf-8")
    html = html.replace('<link rel="stylesheet" href="style.css">', "<style>" + css + "</style>")
    head = "<script>globalThis.KnowMe3Assets=" + json.dumps(pics, separators=(",", ":")) + ";</script>\n"
    preset = {k: v for k, v in (("emailEndpoint", endpoint), ("ownerName", owner)) if v is not None}
    if preset:
        head += "<script>globalThis.KnowMe3Config=" + json.dumps(preset) + ";</script>\n"
    for name in ("config", "content", "science", "engine", "fixed-items", "fixed45", "app"):
        js = (ROOT / f"{name}.js").read_text(encoding="utf-8")
        if "</script" in js.lower():
            raise SystemExit(f"Script terminator in {name}.js")
        html = html.replace(f'<script src="{name}.js"></script>', (head if name == "config" else "") + "<script>" + js + "</script>")
    target = Path(out) if out else OUT
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(html.encode("utf-8"))
    print(target, f"{target.stat().st_size:,} bytes,", len(pics), "pictures", "| settings:", preset or "defaults")

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--endpoint", help="mail sender web app URL (overrides config.js)")
    ap.add_argument("--owner", help="name shown in 'also send a copy to' (empty string hides it)")
    ap.add_argument("--out", help="output file (default dist/know-me-45.html)")
    a = ap.parse_args()
    build(a.endpoint, a.owner, a.out)
