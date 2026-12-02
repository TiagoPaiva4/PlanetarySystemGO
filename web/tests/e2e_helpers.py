"""Helpers para testes Playwright em modo simulação (?sim=1)."""
import contextlib
import functools
import http.server
import socketserver
import threading
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOTS = ROOT / "tests" / "screenshots"


@contextlib.contextmanager
def server():
    class Quiet(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k):
            pass

    handler = functools.partial(Quiet, directory=str(ROOT))
    with socketserver.TCPServer(("127.0.0.1", 0), handler) as httpd:
        t = threading.Thread(target=httpd.serve_forever, daemon=True)
        t.start()
        try:
            yield f"http://127.0.0.1:{httpd.server_address[1]}"
        finally:
            httpd.shutdown()


@contextlib.contextmanager
def browser(extra_args=()):
    with sync_playwright() as p:
        b = p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", *extra_args],
        )
        try:
            yield b
        finally:
            b.close()


def new_page(b, base, query="?sim=1", context=None):
    ctx = context or b.new_context(viewport={"width": 412, "height": 860}, device_scale_factor=1)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "/index.html" + query)
    page.wait_for_function("window.__sim && window.__sim.ready === true", timeout=20000)
    return page, errors


def shot(page, name):
    SHOTS.mkdir(exist_ok=True)
    page.screenshot(path=str(SHOTS / f"{name}.png"))


def start_hunt(page, team="Os Testadores"):
    page.click("#btn-jogar")
    page.fill("#team-name", team)
    page.click("#btn-comecar")
    page.wait_for_selector("#s-colocar.active")
    page.click("#btn-sol")
    page.wait_for_selector("#s-caca.active")


def catch_body(page, body_id, correct=True):
    """Teletransporta até ao corpo até aparecer APANHAR, apanha e responde."""
    for _ in range(40):
        page.evaluate(f"(() => {{ const p = window.__sim.positions()['{body_id}']; window.__sim.teleport(p.x, p.z); }})()")
        page.wait_for_timeout(150)
        if page.is_visible("#btn-apanhar"):
            break
    page.click("#btn-apanhar", force=True)
    page.wait_for_selector("#s-pergunta.active")
    q = page.evaluate("window.__sim.question()")
    idx = q["rightAnswer"] if correct else (q["rightAnswer"] + 1) % 4
    page.click(f"#answers button[data-i='{idx}']")
    return q
