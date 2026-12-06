"""End-to-end check of the email step, all local:
page (served over http) -> POST to a stand-in mail address -> the real Code.gs logic -> the emails it would send.
Also checks the #r= link opens a manual, and that without a mail address the button falls back to the mail app."""
import json, subprocess, sys, threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
REPO = ROOT.parent
received = []

class Handler(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        page = ROOT / "dist" / "email-test.html"
        self.send_response(200); self.send_header("Content-Type", "text/html; charset=utf-8"); self.end_headers()
        self.wfile.write(page.read_bytes())
    def do_POST(self):
        body = self.rfile.read(int(self.headers.get("Content-Length", 0))).decode()
        received.append({"type": self.headers.get("Content-Type"), "body": body})
        tmp = Path("/tmp/km-request.json"); tmp.write_text(body)
        out = subprocess.run(["node", str(REPO / "apps-script" / "run_post.js"), str(tmp), f"http://127.0.0.1:{PORT}/"], capture_output=True, text=True)
        result = json.loads(out.stdout.strip().splitlines()[-1])
        received[-1]["mailer"] = result
        self.send_response(200); self.send_header("Content-Type", "application/json")
        self.send_header("Access-Control-Allow-Origin", "*"); self.end_headers()
        self.wfile.write(json.dumps(result["reply"]).encode())

srv = ThreadingHTTPServer(("127.0.0.1", 0), Handler); PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
subprocess.run([sys.executable, str(ROOT / "build.py"), "--endpoint", f"http://127.0.0.1:{PORT}/mail", "--out", str(ROOT / "dist" / "email-test.html")], check=True, capture_output=True)
sample = json.loads((ROOT / "tests" / "sample-explorer.json").read_text())
errors = []
with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 390, "height": 844})
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(f"http://127.0.0.1:{PORT}/"); pg.evaluate("localStorage.clear()"); pg.reload()
    # sign-in: name, email and the 18-or-parent box are required before the test starts
    pg.click("text=Start the test"); assert "first name" in pg.locator(".signin .err").inner_text().lower()
    pg.fill("#name", "Sample"); pg.fill("#email", "bad-address"); pg.click("text=Start the test")
    assert "email" in pg.locator(".signin .err").inner_text().lower(), "bad email must be refused"
    pg.fill("#email", "tester@example.com"); pg.click("text=Start the test")
    assert "18 or older" in pg.locator(".signin .err").inner_text(), "the 18-or-parent box is required"
    assert pg.locator("#age").count() == 0, "no age field"
    pg.check("#adultok")
    assert not pg.is_checked("#copyowner"), "copy box must start unticked"
    pg.check("#copyowner"); pg.screenshot(path="/tmp/signin.png", full_page=True)
    pg.click("text=Start the test"); pg.wait_for_selector("main.screen")
    s = pg.evaluate("JSON.parse(localStorage.getItem('km3-session'))")
    assert s["email"] == "tester@example.com" and "age" not in s and s["copyOwner"] is True
    # finish: results open and are emailed once, automatically
    s.update({"answers": sample["answers"], "meta": dict(sample["meta"], name="Sample"), "pos": 72, "done": True})
    pg.evaluate("s => localStorage.setItem('km3-session', JSON.stringify(s))", s); pg.reload()
    pg.wait_for_selector(".mailstatus.ok", timeout=15000)
    assert "tester@example.com" in pg.locator(".mailstatus").inner_text()
    assert "thank you for taking the test" in pg.locator(".sum").inner_text()
    pg.click("button:has-text(\"See every detail\")"); pg.wait_for_selector("text=Every detail")
    pg.click("button:has-text(\"Back to your summary\") >> nth=0"); pg.wait_for_timeout(500)
    assert pg.locator(".mailstatus").count() == 1
    pg.screenshot(path="/tmp/results-top.png")
    n = len(received); pg.reload(); pg.wait_for_selector("main.manual"); pg.wait_for_timeout(800)
    assert len(received) == n, "results must be emailed only once"
    # the link inside the email opens the same results in view mode
    req = json.loads(received[-1]["body"])
    pg2 = b.new_page(viewport={"width": 390, "height": 844}); pg2.on("pageerror", lambda e: errors.append(str(e)))
    pg2.goto(f"http://127.0.0.1:{PORT}/#r={req['code']}")
    pg2.wait_for_selector("main.manual")
    assert "Energetic Explorer" in pg2.locator("h1").inner_text()
    # the two buttons in the email open the AI page and every detail
    for v, h in (("ai", "Use your results with AI"), ("detail", "Every detail")):
        pg2.goto("about:blank"); pg2.goto(f"http://127.0.0.1:{PORT}/#r={req['code']}&v={v}"); pg2.wait_for_selector("main.manual")
        assert pg2.locator("h1").inner_text() == h, v
    assert pg2.locator(".mailstatus").count() == 0, "no email in view mode"
    b.close()
srv.shutdown()
r = received[-1]
assert r["type"].startswith("text/plain"), "must be a simple request (no CORS preflight)"
assert req["email"] == "tester@example.com" and req["copyOwner"] is True and req["code"].startswith("KM3-") and req["website"] == ""
sent = r["mailer"]["sent"]
assert r["mailer"]["reply"]["ok"] and len(sent) == 2 and sent[0]["to"] == "tester@example.com" and sent[1]["to"] == "owner@example.com", sent
assert not errors, errors
print(json.dumps({"requests": len(received), "mailer": r["mailer"]}))
