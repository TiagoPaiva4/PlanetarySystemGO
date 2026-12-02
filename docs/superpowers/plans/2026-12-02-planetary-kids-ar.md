# PlanetarySystemGO Kids Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Um jogo web AR para crianças (7–12) em que equipas andam pelo recreio até planetas que se movem nas órbitas, apanham-nos e respondem às perguntas, guiadas pela mascote Astro.

**Architecture:** Página única estática em `webview_kids/`. Lógica pura (órbitas, captura, pontuação, persistência) em ES modules testados com `node --test`; camada A-Frame em WebXR `immersive-ar` (hit-test + dom-overlay) com modo de simulação `?sim=1` para testes em Chrome headless; UI em HTML/CSS por cima da câmara.

**Tech Stack:** HTML/CSS/JS (ES modules, sem build), A-Frame 1.7.1 (vendorizado), WebXR, Web Audio, Speech Synthesis, `node:test`, Playwright (Python) para smoke tests, Python+Pillow para extrair dados.

**Spec:** `docs/superpowers/specs/2026-12-02-planetary-kids-ar-design.md`

## Global Constraints

- Tudo dentro de `webview_kids/`; `webview/`, `webview_v3/`, `webview_antigo/` não são tocados.
- Sem GPS nem AR.js. WebXR `immersive-ar` com `hit-test` e `dom-overlay`.
- A-Frame servido localmente: `webview_kids/vendor/aframe.min.js` (cópia de `aframe-master.min.js` da tag v1.7.1).
- Perguntas/respostas/`rightAnswer` copiadas sem alterações de `webview/data/SystemDataX1.json`.
- Tamanhos do espaço: Pequeno 20 m / Médio 30 m / Grande 40 m (diâmetro).
- Velocidade linear de qualquer planeta ≤ 0,4 m/s; interiores com velocidade angular maior que exteriores.
- Captura a < 1,5 m; "perto" (brilho + vibração) a < 4 m; fora do espaço a > raio + 2 m.
- Pontuação: 4 estrelas na 1.ª tentativa, −1 por erro, mínimo 1; uma pergunta por planeta (sorteada das 5); 9 corpos incluindo o Sol.
- Texto de UI em português de Portugal; balões do Astro ≤ 12 palavras; corpo ≥ 20 px, botões ≥ 28 px.
- Texturas ≤ 512 px.
- Nome da mascote: Astro. História: tempestade solar soltou os planetas.

## Review Focus

1. Refresh / ecrã a apagar a meio do jogo → caderneta e estrelas voltam (Task 4 `storage restores after reload`).
2. Duplo toque rápido numa resposta certa → estrelas contadas uma só vez (Task 4 `answer after correct is ignored`).
3. `localStorage` indisponível (modo privado) → o jogo continua sem guardar, sem erro (Task 4 `storage survives throwing localStorage`).
4. Equipa fora do espaço com um planeta a < 1,5 m → não pode apanhar até voltar (Task 3 `out of bounds wins over catchable`).
5. Rastreio perdido / Sol posto outra vez → progresso mantém-se, planetas já apanhados não reaparecem (Task 7 e2e `replace sun keeps progress`).

---

## File Structure

```
webview_kids/
  index.html            ecrãs + cena A-Frame
  professor.html        página do professor + tapete do Sol imprimível
  manifest.json, sw.js  PWA
  css/kids.css
  data/planets.json     gerado na Task 1
  img/textures/*.jpg    gerado na Task 1
  vendor/aframe.min.js
  js/core/orbits.js     geometria e movimento (puro)
  js/core/catching.js   distâncias, estados de proximidade, guia (puro)
  js/core/game.js       estado do jogo, perguntas, estrelas, medalha (puro)
  js/core/storage.js    persistência tolerante a falhas
  js/ui/mascot.js       SVG do Astro por humor + balão
  js/ui/screens.js      troca de ecrãs, HUD, caderneta, pergunta
  js/ui/audio.js        sons Web Audio, vibração, voz
  js/ar/components.js   componentes A-Frame (sistema solar, colocação do Sol, leitor da câmara)
  js/ar/sim.js          modo simulação (?sim=1) + window.__sim para testes
  js/main.js            liga tudo
  tests/*.test.mjs      node --test
  tests/e2e_*.py        Playwright em ?sim=1
tools/extract_kids_data.py
```

---

### Task 1: Dados e texturas

**Files:**
- Create: `tools/extract_kids_data.py`, `webview_kids/data/planets.json`, `webview_kids/img/textures/<id>.jpg`, `webview_kids/vendor/aframe.min.js`
- Test: `webview_kids/tests/data.test.mjs`

**Interfaces:**
- Produces: `planets.json` = `{ "bodies": [ { "id": "sol"|"mercurio"|…|"neptuno", "name": "Sol", "order": 0..8, "color": "#hex", "size": number, "texture": "img/textures/<id>.jpg", "fact": string, "questions": [ {question, answers[4], rightAnswer} ] } ] }`, ordenados por `order`.

- [ ] **Step 1: Write the failing test** `data.test.mjs`: carrega `planets.json` e `../../webview/data/SystemDataX1.json`; asserts: 9 corpos, ids `["sol","mercurio","venus","terra","marte","jupiter","saturno","urano","neptuno"]`; para cada corpo `questions` deep-equal às do original reduzidas a `{question, answers, rightAnswer}`; `fact` não vazio e ≤ 12 palavras; ficheiro de textura existe; `size` entre 0.25 e 0.8 (Sol 0.8).
- [ ] **Step 2:** `node --test webview_kids/tests/` → FAIL (ficheiro não existe).
- [ ] **Step 3:** Implementar `tools/extract_kids_data.py <source.json> <out_dir>`: descodifica `texture` base64, redimensiona para ≤ 512 px com Pillow, grava JPEG q80; escreve `planets.json` com os factos (escritos pelo implementador, corretos, 1 frase, ≤ 12 palavras) e cores. Tamanhos: Sol 0.8, Júpiter 0.6, Saturno 0.55, Úrano/Neptuno 0.45, Terra/Vénus 0.4, Marte 0.32, Mercúrio 0.28. Copiar `aframe-master.min.js` v1.7.1 para `vendor/aframe.min.js`.
- [ ] **Step 4:** Correr o script e o teste → PASS.
- [ ] **Step 5:** Commit `feat(kids): dados e texturas do jogo infantil`.

### Task 2: Órbitas

**Files:** Create `webview_kids/js/core/orbits.js`; Test `webview_kids/tests/orbits.test.mjs`

**Interfaces:**
- Consumes: corpos de `planets.json`.
- Produces:
  - `buildSystem(bodies: Body[], diameterM: 20|30|40) -> Orbit[]`, `Orbit = { id, radius, omega /*rad/s*/, startAngle /*rad*/ }`; Sol `radius 0, omega 0`.
  - `positionAt(orbit: Orbit, tSec: number) -> {x: number, z: number}` (metros, Sol na origem).

- [ ] **Step 1: Tests:** para 20/30/40: raio de Mercúrio = 2, de Neptuno = D/2 − 1, raios igualmente espaçados; `omega*radius ≤ 0.4` para todos e Mercúrio = 0.4 (±1e-9); `omega` estritamente decrescente para fora; `startAngle`s distintos dois a dois (> 0.3 rad mod 2π); `positionAt` mantém `hypot(x,z) == radius` e volta ao início após `2π/omega`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** Implementar. Velocidade linear `v_i = 0.4 * sqrt(r_mercurio / r_i)`, `omega = v/r`; `startAngle_i = i * 2.39996` (ângulo de ouro).
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(kids): modelo de órbitas apanháveis`.

### Task 3: Captura e guia

**Files:** Create `webview_kids/js/core/catching.js`; Test `webview_kids/tests/catching.test.mjs`

**Interfaces:**
- Produces:
  - `CATCH_M = 1.5`, `NEAR_M = 4`, `STEP_M = 0.6`
  - `proximity(distM: number, playerRadiusFromSun: number, spaceRadius: number) -> 'out'|'catchable'|'near'|'far'`
  - `toSteps(distM) -> number` (`Math.max(1, Math.round(distM / STEP_M))`)
  - `nearestUncaught(player: {x,z}, orbits: Orbit[], caught: Set<string>, tSec) -> {id, dist, bearing /*rad, plano xz*/} | null`

- [ ] **Step 1: Tests:** 1.49 → catchable; 1.5 → near; 3.99 → near; 4 → far; `out of bounds wins over catchable` (dist 1, playerRadius = spaceRadius + 2.01 → 'out'); `toSteps(0.1)=1`, `toSteps(6)=10`; `nearestUncaught` ignora apanhados e devolve `null` quando todos apanhados.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(kids): regras de proximidade e guia`.

### Task 4: Estado do jogo e persistência

**Files:** Create `webview_kids/js/core/game.js`, `webview_kids/js/core/storage.js`; Test `webview_kids/tests/game.test.mjs`

**Interfaces:**
- Produces (`game.js`):
  - `createGame({team: {name, color}, diameter, bodies, rng = Math.random}) -> Game`
  - `Game.catch(id) -> Question` (sorteia 1 das 5; marca `pending`; repetir devolve a mesma)
  - `Game.answer(index) -> {correct: boolean, stars: number /*ganhas agora, 0 se errado*/, done: boolean /*planeta concluído*/}`
  - `Game.isCaught(id)`, `Game.caughtIds() -> string[]`, `Game.totalStars`, `Game.isComplete()`, `Game.medal() -> 'ouro'|'prata'|'bronze'` (ouro ≥ 30, prata ≥ 20)
  - `Game.toJSON()`, `restoreGame(json, bodies) -> Game`
- Produces (`storage.js`): `saveGame(game)`, `loadGame(bodies) -> Game|null`, `clearGame()`; chave `psgo-kids-v1`.

- [ ] **Step 1: Tests:** certo à 1.ª = 4; errado, errado, certo = 2; 4 erros e certo = 1; `answer after correct is ignored` (retorna `{correct:false, stars:0, done:true}` sem somar); `catch` de corpo já concluído lança erro; completo após 9; medalhas nos limites 30/29/20/19; `storage restores after reload` (stub de `localStorage` em memória, save → load igual em `caughtIds`, `totalStars`, `team`); `storage survives throwing localStorage` (getter que lança → `saveGame` não lança, `loadGame` devolve `null`).
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(kids): estado do jogo, estrelas e gravação`.

### Task 5: UI, mascote e sons

**Files:** Create `webview_kids/index.html` (sem cena ainda), `css/kids.css`, `js/ui/mascot.js`, `js/ui/screens.js`, `js/ui/audio.js`; Test `webview_kids/tests/mascot.test.mjs`, `webview_kids/tests/e2e_ui.py`

**Interfaces:**
- Produces:
  - `mascotSVG(mood: 'acenar'|'feliz'|'pensar'|'animar'|'festa'|'preocupado') -> string`
  - `say(text: string, mood)` — atualiza balão `#astro`, mostra 🔊 que chama `speak(text)`
  - `showScreen(id: 'inicio'|'equipa'|'compat'|'colocar'|'caca'|'pergunta'|'fim')`
  - `renderHud({caughtIds, bodies, totalStars, guide: {name, steps, bearingDeg}|null, state})`
  - `renderQuestion({body, question, onAnswer(i)})`, `markAnswer(i, correct)`
  - `renderEnd({team, totalStars, medal})`
  - `audio.js`: `sfx('apanhar'|'certo'|'errado'|'perto'|'festa')`, `vibrate(ms)`, `speak(text)` (voz `pt-PT` se existir)
- Ecrã `equipa`: nome pré-preenchido aleatório de `["Os Foguetões","As Estrelas Cadentes","Os Cometas","Os Astronautas"]`, 4 cores, tamanho 20/30/40 (30 por omissão). Respostas com formas ▲ ● ■ ◆ e cores distintas.

- [ ] **Step 1: Tests:** `mascotSVG` devolve `<svg` para cada humor e lança para humor desconhecido; `e2e_ui.py` abre `index.html?sim=1&ui=only` em Chrome headless (`/usr/bin/google-chrome`), percorre início → equipa, verifica botões ≥ 28 px de fonte e screenshot de cada ecrã para revisão visual.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar (Astro original: extraterrestre verde-água com capacete, antena, olhos grandes). **Step 4:** PASS + ver screenshots.
- [ ] **Step 5:** Commit `feat(kids): ecrãs, mascote Astro e sons`.

### Task 6: Cena AR e modo simulação

**Files:** Create `webview_kids/js/ar/components.js`, `webview_kids/js/ar/sim.js`; Modify `webview_kids/index.html` (adicionar `<a-scene>`)

**Interfaces:**
- Consumes: `buildSystem`, `positionAt` (Task 2).
- Produces:
  - Componente `sun-placer`: em AR usa `ar-hit-test` do A-Frame; emite `sun-placed` com `{x,y,z}` mundo. Em sim, coloca na origem ao clicar.
  - Componente `solar-system` (schema `diameter`): cria Sol, esferas texturadas e anéis no chão; `setOrigin({x,y,z})`, `freeze(id)`, `hide(id)`, `getPlayerLocal() -> {x,z}` (câmara relativa ao Sol), evento `tick-state` cada 100 ms com `{player, positions: {id: {x,z}}, t}`; `highlight(id, on)`.
  - `startAR() -> Promise<void>` (entra em `immersive-ar` com `requiredFeatures: ['hit-test','local-floor']`, `optionalFeatures: ['dom-overlay']`, `domOverlay.root = #ui`); evento `tracking-lost`/`tracking-ok` a partir de `XRViewerPose` nula/emulatedPosition.
  - `sim.js`: se `?sim=1`, câmara 1.6 m com `wasd-controls` e `look-controls`, chão cinzento, e `window.__sim = { teleport(x,z), time(tSec) }`.

- [ ] **Step 1: Test** `tests/e2e_sim.py`: em `?sim=1`, colocar Sol, `__sim.teleport` para a posição de Mercúrio dada por `tick-state` → `#btnApanhar` visível em < 1 s; teleport para 20 m fora → aviso de "volta para o recreio".
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(kids): cena WebXR e modo simulação`.

### Task 7: Ligar o jogo completo

**Files:** Create `webview_kids/js/main.js`; Test `webview_kids/tests/e2e_game.py`

**Interfaces:**
- Consumes: tudo acima.
- Fluxo: início → equipa → (WebXR suportado? senão `compat`) → `colocar` ("Vai até ao centro e aponta para o chão") → `caca`. Em cada `tick-state`: `proximity` → HUD (seta + passos para `nearestUncaught`), brilho/vibração ao entrar em `near`, botão APANHAR em `catchable`, pausa e aviso em `out`. APANHAR → `freeze` + `sfx('apanhar')` → `pergunta` com `fact` + pergunta (Astro diz o facto). Certo → confetes, `hide(id)`, `saveGame`, volta à caça; 9/9 → `fim`. `tracking-lost` → Astro "Aponta o telemóvel para o chão para eu me encontrar" + botão "Pôr o Sol outra vez". Arranque retoma `loadGame` se existir ("Continuar com <equipa>?" / "Novo jogo").
- Mensagem inicial ao entrar na caça: "Anda, não corras! Olha à tua volta."

- [ ] **Step 1: Test** `e2e_game.py` (sim): joga os 9 corpos por teleport + resposta certa (lida de `planets.json` através de `window.__sim.question()`), espera ecrã `fim` com 36 estrelas e medalha Ouro; `replace sun keeps progress`: após 3 capturas, "Pôr o Sol outra vez" → caderneta continua 3/9 e esses 3 não reaparecem; reload a meio → oferece continuar com estrelas iguais.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(kids): fluxo completo do jogo`.

### Task 8: Professor, compatibilidade e PWA

**Files:** Create `webview_kids/professor.html`, `webview_kids/manifest.json`, `webview_kids/sw.js`; Modify `webview_kids/index.html` (link "Sou professor", registo do SW); Test `webview_kids/tests/pwa.test.mjs`

**Interfaces:**
- `professor.html`: 3 passos do spec; secção imprimível (`@media print`) com tapete do Sol A4 (Sol + seta + "Ponham o Sol aqui"); QR para o URL do jogo gerado com `vendor/qrcode.js` (cópia de `kazuhikoarase/qrcode-generator`, `js/qrcode.js`, MIT); verificação "Este telemóvel consegue jogar?" via `navigator.xr.isSessionSupported('immersive-ar')`.
- `sw.js`: cache `psgo-kids-v1` com lista explícita de ficheiros.

- [ ] **Step 1: Tests:** `pwa.test.mjs` lê a lista de `sw.js` e verifica que todos os ficheiros existem e que todos os ficheiros de `js/`, `css/`, `data/`, `img/`, `vendor/` estão na lista; `e2e_ui.py` estendido: `professor.html` mostra um `<canvas>`/`<img>` de QR não vazio.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS; screenshot de `professor.html` e da pré-visualização de impressão.
- [ ] **Step 5:** Commit `feat(kids): página do professor e PWA`.
