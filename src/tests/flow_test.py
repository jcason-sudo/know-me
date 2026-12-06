"""Phone-size run through the whole v3 test: answers every screen, checks the manual, the code and the friend flow."""
import json, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT = Path(__file__).resolve().parent.parent
URL = (ROOT / "dist" / "know-me-v3.html").as_uri()
SHOTS = Path(sys.argv[1]) if len(sys.argv) > 1 else None
errors = []

def shot(pg, name):
    if SHOTS: SHOTS.mkdir(parents=True, exist_ok=True); pg.screenshot(path=str(SHOTS / f"{name}.png"), full_page=False)

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 390, "height": 844})
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errors.append(m.text))
    pg.goto(URL)
    shot(pg, "00-home")
    pg.fill("#name", "Tester")
    pg.fill("#email", "tester@example.com"); pg.check("#adultok")
    pg.click("text=Start the test")
    seen = set(); steps = 0
    while steps < 120:
        steps += 1
        pg.wait_for_timeout(120)
        if pg.locator("main.manual").count(): break
        main = pg.locator("main").first
        cls = main.get_attribute("class") or ""
        fmt = next((c[2:] for c in cls.split() if c.startswith("f-")), "intro")
        assert fmt != "intro", "one test: no chapter screens"
        if steps == 3: assert "Question" in main.inner_text() and "of 64" in main.inner_text(), "progress label"
        if fmt not in seen: seen.add(fmt); shot(pg, f"{len(seen):02d}-{fmt}")
        if fmt == "intro":
            pg.locator("button.primary").first.click(); continue
        if fmt in ("statement", "picture"):
            assert pg.locator("button.next").is_disabled(), "Next must wait for an answer"
            k = 3 if "Quick check" in main.inner_text() else 0
            pg.locator(".stack.four .btn").nth(k).click(); pg.wait_for_timeout(60)
            assert pg.locator(".stack.four .btn.on").count() == 1, "answer not marked"
            assert main.get_attribute("class") == cls, "moved on before Next"
            pg.click("button.next"); continue
        if fmt == "pair":
            pg.locator(".card").first.click(); pg.click("button.next"); continue
        if fmt in ("scenario", "choice"):
            pg.locator(".stack .btn").first.click(); pg.click("button.next"); continue
        if fmt == "multi":
            pg.locator(".stack .btn").nth(0).click(); pg.locator(".stack .btn").nth(2).click(); pg.click("button.next"); continue
        if fmt == "bestworst":
            pg.locator(".vcard").nth(0).click(); pg.locator(".vcard").nth(3).click(); pg.click("button.next"); continue
        if fmt == "reply":
            pg.locator(".reply").first.click(); pg.click("button.next"); continue
        if fmt == "order":
            assert "not scored" in main.inner_text()
            for i in range(6): pg.locator(".order").nth(i).click()
            shot(pg, "order-done"); pg.click("button.next"); continue
        raise SystemExit("Unknown screen " + cls)
    assert pg.locator("main.manual").count(), "manual did not appear"
    # results open on the summary (3.0-pilot.4): five parts, the first one open, two buttons
    assert pg.locator("details.part").count() == 5, "summary parts missing"
    assert pg.locator("details.part[open]").count() == 1
    assert pg.locator(".sfield dt").count() >= 2
    width = pg.evaluate("document.documentElement.scrollWidth")
    summary_text = pg.locator("main.manual").inner_text()
    assert "thank you for taking the test" in summary_text and "You're" in pg.locator("h1").inner_text()
    shot(pg, "90-summary")
    pg.click("button:has-text(\"Use my results with AI\")")
    assert pg.locator("h1").inner_text() == "Use your results with AI" and pg.locator(".aibox").count() == 1 and pg.locator(".prompts li").count() >= 5
    shot(pg, "90-ai")
    pg.click("button:has-text(\"Back to your summary\") >> nth=0")
    assert pg.locator("details.part").count() == 5
    pg.click("button:has-text(\"See every detail\")")
    assert pg.locator("h1").inner_text() == "Every detail"
    secs = pg.locator("main.manual section").count()
    assert secs == 13, "detail view should hold every section"
    text = pg.locator("main.manual").inner_text()
    width = max(width, pg.evaluate("document.documentElement.scrollWidth"))
    shot(pg, "90-manual-top")
    pg.click("text=Send my results to someone")
    code = pg.locator("dialog textarea").input_value()
    shot(pg, "91-send")
    assert "KM3-" in code, "no results code"
    pg.click("dialog >> button:has-text(\"Close\")")
    pg.evaluate("window.scrollTo(0, document.body.scrollHeight*0.35)"); shot(pg, "92-manual-mid")
    # friend flow
    pg2 = b.new_page(viewport={"width": 390, "height": 844}); pg2.on("pageerror", lambda e: errors.append(str(e)))
    pg2.goto(URL); pg2.evaluate("localStorage.clear()"); pg2.reload()
    pg2.fill("#name", "Pal"); pg2.fill("#email", "pal@example.com"); pg2.check("#adultok")
    pg2.click("text=Describe a friend instead"); pg2.fill("#friendof", "Tester"); pg2.click("text=Describe my friend")
    for i in range(10):
        pg2.wait_for_timeout(150)
        if i == 0: shot(pg2, "93-friend")
        pg2.locator(".stack.four .btn").nth(1).click(); pg2.click("button.next"); pg2.wait_for_timeout(150)
    fcode = pg2.locator("textarea").input_value()
    assert fcode.startswith("KMF-"), "no friend code"
    pg.click("text=Add a friend's view"); pg.fill("#fcode", fcode); pg.click("text=Show their view")
    assert pg.locator("#sec-friend").count() == 1, "friend view missing"
    pg.locator("#sec-friend").scroll_into_view_if_needed(); shot(pg, "94-friend-view")
    b.close()
print(json.dumps({"steps": steps, "formats": sorted(seen), "sections": secs, "scrollWidth": width, "codeLen": len(code), "errors": errors, "summaryWords": len(summary_text.split()), "words": len(text.split())}))
assert not errors, errors
assert width <= 390, "page scrolls sideways"
