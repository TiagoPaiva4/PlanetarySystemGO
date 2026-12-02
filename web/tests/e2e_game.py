"""Testes end-to-end do jogo em modo simulação. Correr: python3 tests/e2e_game.py"""
import json
import sys

from e2e_helpers import ROOT, browser, catch_body, new_page, server, shot, start_hunt

BODIES = json.loads((ROOT / "data" / "planets.json").read_text())["bodies"]
IDS = [b["id"] for b in BODIES]
results = []


def check(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("PASS " if cond else "FAIL ") + name + (f" — {detail}" if detail and not cond else ""))


def test_ui(b, base):
    page, errors = new_page(b, base)
    check("inicio visible", page.is_visible("#s-inicio.active"))
    shot(page, "01-inicio")
    page.click("#btn-jogar")
    check("equipa visible", page.is_visible("#s-equipa.active"))
    check("team name prefilled", page.input_value("#team-name") != "")
    size = page.evaluate("parseFloat(getComputedStyle(document.querySelector('#btn-comecar')).fontSize)")
    check("big buttons >= 28px", size >= 28, str(size))
    body = page.evaluate("parseFloat(getComputedStyle(document.body).fontSize)")
    check("body text >= 20px", body >= 20, str(body))
    shot(page, "02-equipa")
    check("no page errors (ui)", not errors, "; ".join(errors))
    page.context.close()


def test_full_game(b, base):
    page, errors = new_page(b, base)
    start_hunt(page)
    shot(page, "03-caca-inicio")
    check("sun is catchable at start", page.is_visible("#btn-apanhar"))
    # fora do espaço
    page.evaluate("window.__sim.teleport(0, 25)")
    page.wait_for_timeout(300)
    check("out of bounds banner", page.is_visible("#banner-out"))
    check("no catch while out", not page.is_visible("#btn-apanhar"))
    shot(page, "04-fora")
    # guia
    page.evaluate("window.__sim.teleport(0, 0)")
    page.wait_for_timeout(300)
    for i, bid in enumerate(IDS):
        catch_body(page, bid)
        if i == 0:
            shot(page, "05-pergunta-certa")
        page.wait_for_selector("#s-caca.active, #s-fim.active", timeout=6000)
        if i == 2:
            page.evaluate("window.__sim.teleport(3, 3)")
            page.wait_for_timeout(300)
            shot(page, "06-caca-guia")
    page.wait_for_selector("#s-fim.active", timeout=6000)
    shot(page, "07-fim")
    check("final stars 36", page.inner_text("#end-stars").strip() == "36", page.inner_text("#end-stars"))
    check("gold medal", page.get_attribute("#end-medal", "data-medal") == "ouro")
    check("no page errors (game)", not errors, "; ".join(errors))
    page.context.close()


def test_wrong_and_replace_and_reload(b, base):
    ctx = b.new_context(viewport={"width": 412, "height": 860})
    page, errors = new_page(b, base, context=ctx)
    start_hunt(page, "Os Cometas")
    # Sol: errar uma vez → 3 estrelas
    catch_body(page, "sol", correct=False)
    page.wait_for_timeout(300)
    check("wrong answer marked", page.locator("#answers button.wrong").count() == 1)
    shot(page, "08-pergunta-errada")
    q = page.evaluate("window.__sim.question()")
    page.click(f"#answers button[data-i='{q['rightAnswer']}']")
    page.wait_for_selector("#s-caca.active", timeout=6000)
    check("3 stars after one mistake", page.inner_text("#hud-stars").strip() == "3", page.inner_text("#hud-stars"))
    # dupla resposta não conta duas vezes
    for _ in range(40):
        page.evaluate("(() => { const p = window.__sim.positions()['mercurio']; window.__sim.teleport(p.x, p.z); })()")
        page.wait_for_timeout(150)
        if page.is_visible("#btn-apanhar"):
            break
    page.click("#btn-apanhar", force=True)
    page.wait_for_selector("#s-pergunta.active")
    q = page.evaluate("window.__sim.question()")
    page.evaluate(f"(() => {{ const b = document.querySelector(\"#answers button[data-i='{q['rightAnswer']}']\"); b.click(); b.click(); b.click(); }})()")
    page.wait_for_selector("#s-caca.active", timeout=6000)
    check("double tap counted once", page.inner_text("#hud-stars").strip() == "7", page.inner_text("#hud-stars"))
    catch_body(page, "venus")
    page.wait_for_selector("#s-caca.active", timeout=6000)
    # pôr o Sol outra vez
    page.click("#btn-menu")
    page.click("#btn-resol")
    page.wait_for_selector("#s-colocar.active")
    page.evaluate("window.__sim.teleport(4, -2)")
    page.click("#btn-sol")
    page.wait_for_selector("#s-caca.active")
    check("replace sun keeps progress", page.locator("#hud-book .dot.got").count() == 3)
    vis = page.evaluate("window.__sim.visibleIds()")
    check("caught bodies stay hidden", not ({"sol", "mercurio", "venus"} & set(vis)), str(vis))
    # reload
    page.reload()
    page.wait_for_function("window.__sim && window.__sim.ready === true", timeout=20000)
    check("continue offered after reload", page.is_visible("#btn-continuar"))
    check("continue shows team", "Os Cometas" in page.inner_text("#btn-continuar"))
    shot(page, "09-continuar")
    page.click("#btn-continuar")
    page.wait_for_selector("#s-colocar.active")
    page.click("#btn-sol")
    page.wait_for_selector("#s-caca.active")
    check("stars restored", page.inner_text("#hud-stars").strip() == "11", page.inner_text("#hud-stars"))
    check("no page errors (resume)", not errors, "; ".join(errors))
    ctx.close()


def test_room(b, base):
    page, errors = new_page(b, base)
    page.click("#btn-jogar")
    page.click("#space-sizes [data-d='4']")
    page.click("#btn-comecar")
    page.wait_for_selector("#s-colocar.active")
    page.click("#btn-sol")
    page.wait_for_selector("#s-caca.active")
    page.wait_for_timeout(400)
    check("room: radar shows sun + 8 planets", page.locator("#radar circle").count() == 2 + 9, str(page.locator("#radar circle").count()))
    far = page.evaluate("Math.max(...Object.values(window.__sim.positions()).map(p => Math.hypot(p.x, p.z)))")
    check("room: whole system within 2 m", far <= 1.81, str(far))
    page.wait_for_timeout(1500)
    lv = page.evaluate("""(() => {
      const cam = document.querySelector('a-scene').camera; const v = new THREE.Vector3(); cam.getWorldPosition(v);
      const ys = [...document.querySelectorAll('#system [data-body]')].map(e => { const w = new THREE.Vector3(); e.object3D.getWorldPosition(w); return w.y; });
      const rings = [...document.querySelectorAll('#system > a-ring')].map(e => { const w = new THREE.Vector3(); e.object3D.getWorldPosition(w); return w.y; });
      return { cam: v.y, planets: ys, rings };
    })()""")
    check("planets at eye level", all(abs(y - (lv["cam"] - 0.15)) < 0.05 for y in lv["planets"]), str(lv))
    check("orbits at the same height as planets", all(abs(y - (lv["cam"] - 0.15)) < 0.05 for y in lv["rings"]), str(lv["rings"][:3]))
    page.evaluate("window.__sim.teleport(0, 1.2)")
    page.wait_for_timeout(300)
    shot(page, "15-sala")
    catch_body(page, "sol")
    page.wait_for_selector("#s-caca.active", timeout=6000)
    catch_body(page, "mercurio")
    page.wait_for_selector("#s-caca.active", timeout=6000)
    check("room: two caught", page.locator("#hud-book .dot.got").count() == 2)
    check("no page errors (room)", not errors, "; ".join(errors))
    page.context.close()


def test_compat(b, base):
    page = b.new_page(viewport={"width": 412, "height": 860})
    page.goto(base + "/index.html")
    page.wait_for_timeout(1500)
    page.click("#btn-jogar")
    page.click("#btn-comecar")
    page.wait_for_selector("#s-compat.active", timeout=5000)
    check("compat screen without WebXR", page.is_visible("#s-compat.active"))
    shot(page, "10-compat")
    page.close()


def test_professor(b, base):
    page = b.new_page(viewport={"width": 800, "height": 1100})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(base + "/professor.html")
    page.wait_for_selector("#qr svg, #qr img, #qr canvas", timeout=5000)
    box = page.query_selector("#qr").bounding_box()
    check("teacher QR rendered", box and box["width"] > 100, str(box))
    check("teacher steps present", page.locator(".steps li").count() == 3)
    check("teacher compat result", page.inner_text("#compat-result").strip() != "")
    shot(page, "11-professor")
    page.emulate_media(media="print")
    shot(page, "12-professor-print")
    check("print shows sun mat", page.is_visible("#tapete"))
    check("no page errors (professor)", not errors, "; ".join(errors))
    page.close()


if __name__ == "__main__":
    only = sys.argv[1:]
    with server() as base, browser() as b:
        for fn in [test_ui, test_full_game, test_wrong_and_replace_and_reload, test_room, test_compat, test_professor]:
            if not only or fn.__name__ in only:
                try:
                    fn(b, base)
                except Exception as e:  # noqa: BLE001
                    check(fn.__name__ + " crashed", False, repr(e)[:1500])
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)}/{len(results)} passed")
    sys.exit(1 if failed else 0)
