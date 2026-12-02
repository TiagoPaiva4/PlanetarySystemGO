"""AR leve com câmara falsa e sensores simulados. Correr: python3 tests/e2e_lite.py"""
import math
import sys

from e2e_helpers import browser, server, shot

FAKE = ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"]
results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("PASS " if cond else "FAIL ") + name + (f" — {detail}" if detail and not cond else ""))


SENSORS_JS = """
window.__fake = { alpha: 0, beta: 90, gamma: 0 };
setInterval(() => {
  const f = window.__fake;
  window.dispatchEvent(new DeviceOrientationEvent('deviceorientationabsolute', { alpha: f.alpha, beta: f.beta, gamma: f.gamma, absolute: true }));
}, 50);
window.__walk = (seconds) => new Promise((res) => {
  const t0 = performance.now(); const hz = 60;
  const id = setInterval(() => {
    const s = (performance.now() - t0) / 1000; // sinal segue o tempo real, como num telemóvel
    const y = 9.81 + 3 * Math.sin(2 * Math.PI * 2 * s);
    window.dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: { x: 0, y, z: 0 }, interval: 16 }));
    if (s >= seconds) { clearInterval(id); res(); }
  }, 1000 / hz);
});
"""


def test_lite(b, base):
    ctx = b.new_context(viewport={"width": 412, "height": 860}, permissions=["camera"])
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "/index.html")
    page.wait_for_timeout(1500)
    page.evaluate(SENSORS_JS)
    page.click("#btn-jogar")
    page.click("#btn-comecar")
    page.wait_for_selector("#s-colocar.active", timeout=8000)
    check("lite mode starts without ARCore", page.evaluate("document.body.classList.contains('lite')"))
    check("camera video playing", page.evaluate("(() => { const v = document.querySelector('#camfeed'); return !v.hidden && v.readyState >= 2; })()"))
    check("absolute compass used", page.evaluate("window.__lite.source()") == "absolute")
    check("camera drawn as 3D background", page.evaluate("window.__lite.background()") == "video")
    page.click("#btn-sol")
    page.wait_for_selector("#s-caca.active")
    page.wait_for_timeout(300)
    check("sun catchable at start (lite)", page.is_visible("#btn-apanhar"))
    shot(page, "13-lite-caca")
    # andar 5 s virado a norte → ~10 passos → ~6 m para -z
    page.evaluate("window.__walk(1)")
    check("motion samples reach the step detector", page.evaluate("window.__lite.samples()") > 5)
    # o contador de passos é testado em lite.test.mjs; aqui testamos a deslocação
    # (em Chrome headless a renderização por software abranda os eventos de movimento)
    page.evaluate("window.__lite.step(10)")
    pos = page.evaluate("window.__lite.position()")
    steps = page.evaluate("window.__lite.steps()")
    check("steps move the player", steps >= 10, str(steps))
    check("walked north", pos["z"] < -4.5 and abs(pos["x"]) < 0.6, str(pos))
    # rodar para oeste
    page.evaluate("window.__fake.alpha = 90")
    page.wait_for_function("Math.abs(window.__lite.heading() * 180 / Math.PI + 90) < 5", timeout=8000)
    h = math.degrees(page.evaluate("window.__lite.heading()"))
    check("heading follows compass (west = -90)", abs(h + 90) < 5, str(h))
    page.evaluate("window.__lite.step(5)")
    pos2 = page.evaluate("window.__lite.position()")
    check("walked west", pos2["x"] < pos["x"] - 2, f"{pos} -> {pos2}")
    # sair para o início pára a câmara
    page.click("#btn-menu")
    page.click("#btn-sair")
    page.wait_for_selector("#s-inicio.active")
    check("leaving stops camera", page.evaluate("document.querySelector('#camfeed').hidden && !document.body.classList.contains('lite')"))
    check("no page errors (lite)", not errors, "; ".join(errors))
    ctx.close()


def test_ar_claimed_without_gyro(b, base):
    """Galaxy A14 4G: o Chrome diz que suporta AR mas não há giroscópio → AR leve com câmara."""
    ctx = b.new_context(viewport={"width": 412, "height": 860}, permissions=["camera"])
    ctx.add_init_script("""
      Object.defineProperty(navigator, 'xr', { value: { isSessionSupported: async () => true }, configurable: true });
      setInterval(() => window.dispatchEvent(new DeviceMotionEvent('devicemotion', { accelerationIncludingGravity: { x: 0, y: 9.81, z: 0 }, interval: 16 })), 16);
    """)
    page = ctx.new_page()
    page.goto(base + "/index.html")
    page.wait_for_timeout(2000)
    page.evaluate(SENSORS_JS)
    page.click("#btn-jogar")
    page.click("#btn-comecar")
    page.wait_for_selector("#s-colocar.active", timeout=8000)
    check("AR claimed + no gyro → lite with camera", page.evaluate("document.body.classList.contains('lite') && !document.querySelector('#camfeed').hidden"))
    page.click("#btn-sol")
    page.wait_for_selector("#s-caca.active")
    page.click("#btn-menu")
    check("menu shows mode", "AR leve" in page.inner_text("#menu-mode"), page.inner_text("#menu-mode"))
    ctx.close()


def test_no_compass(b, base):
    ctx = b.new_context(viewport={"width": 412, "height": 860}, permissions=["camera"])
    page = ctx.new_page()
    page.goto(base + "/index.html")
    page.wait_for_timeout(1500)
    page.click("#btn-jogar")
    page.click("#btn-comecar")
    page.wait_for_selector("#s-compat.active", timeout=8000)
    check("no compass → compat with reason", "bússola" in page.inner_text("#compat-why"), page.inner_text("#compat-why"))
    check("no compass → camera released", page.evaluate("document.querySelector('#camfeed').hidden"))
    ctx.close()


def test_sensor_page(b, base):
    ctx = b.new_context(viewport={"width": 412, "height": 900}, permissions=["camera"])
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "/sensores.html")
    page.evaluate(SENSORS_JS)
    page.evaluate("window.__fake.alpha = 90")
    page.click("#start")
    page.evaluate("window.__walk(3)")
    page.wait_for_timeout(1500)
    check("sensor page verdict lite", "AR leve" in page.inner_text("#verdict"), page.inner_text("#verdict"))
    check("sensor page heading west = 270", page.inner_text("#heading").strip() == "270", page.inner_text("#heading"))
    st = int(page.inner_text("#steps"))
    check("sensor page counts steps", 5 <= st <= 7, str(st))
    check("sensor page no gyro detected", "não" in page.inner_text("#r-gyro"))
    shot(page, "14-sensores")
    check("no page errors (sensores)", not errors, "; ".join(errors))
    ctx.close()


if __name__ == "__main__":
    with server() as base, browser(FAKE) as b:
        for fn in [test_lite, test_ar_claimed_without_gyro, test_no_compass, test_sensor_page]:
            try:
                fn(b, base)
            except Exception as e:  # noqa: BLE001
                check(fn.__name__ + " crashed", False, repr(e)[:800])
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)}/{len(results)} passed")
    sys.exit(1 if failed else 0)
