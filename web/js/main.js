// Liga dados, regras, cena e ecrãs.
import './ar/components.js';
import { arSupported, enterAR } from './ar/components.js';
import { isSim, setupSim, exposeSimApi } from './ar/sim.js';
import { liteAvailable, startLite, stopLite } from './ar/lite.js';
import { chooseMode, probeGyro } from './core/mode.js';
import { startDebug } from './ui/debug.js';
import { liteSource } from './ar/lite.js';
import { buildSystem } from './core/orbits.js';
import { proximity, nearestUncaught, toSteps, thresholdsFor } from './core/catching.js';
import { radarPoint, bodyScaleFor } from './core/view.js';
import { createGame } from './core/game.js';
import { saveGame, loadGame, clearGame } from './core/storage.js';
import {
  paintMascots, showScreen, say, toast, confetti, renderHud, renderQuestion, markAnswer, renderEnd, renderRadar,
} from './ui/screens.js';
import { sfx, vibrate, speak } from './ui/audio.js';

const $ = (s) => document.querySelector(s);
const TEAM_NAMES = ['Os Foguetões', 'As Estrelas Cadentes', 'Os Cometas', 'Os Astronautas'];
const TEAM_COLORS = ['#ff4f8b', '#3a86ff', '#2ec27e', '#ff8a3d'];
const TICK_MS = 100;

const scene = $('#scene');
const cam = $('#cam');
const systemEl = $('#system');
const video = $('#camfeed');
const forceLite = new URLSearchParams(location.search).get('modo') === 'leve';

let bodies = [];
let orbits = [];
let game = null;
let system = null;
let supportsAR = false;
let hasGyro = null;
let loop = null;
let lastState = null;
let target = null; // { id, dist } do corpo mais próximo
let answering = false;
let inAR = false;
let mode = null; // 'sim' | 'ar' | 'lite'

const team = { name: TEAM_NAMES[Math.floor(Math.random() * TEAM_NAMES.length)], color: TEAM_COLORS[0] };
let diameter = 30;

// ---------- arranque ----------
async function boot() {
  paintMascots();
  bodies = (await (await fetch('data/planets.json')).json()).bodies;
  setupTeamScreen();
  wireButtons();
  offerContinue();
  if (!scene.hasLoaded) await new Promise((r) => scene.addEventListener('loaded', r, { once: true }));
  systemEl.setAttribute('solar-system', '');
  cam.setAttribute('tracking-watch', '');
  system = systemEl.components['solar-system'];
  if (isSim) {
    setupSim(scene, cam);
    exposeSimApi({ system, cam, getQuestion: () => game?.pending?.question ?? null, getState: () => lastState });
  } else {
    supportsAR = await arSupported();
    hasGyro = await probeGyro();
  }
  scene.addEventListener('exit-vr', onExitAR);
  if (new URLSearchParams(location.search).get('debug') === '1') {
    startDebug(() => ({
      modo: mode, ARCore: supportsAR, giroscopio: hasGyro, https: window.isSecureContext,
      bussola: liteSource(), passos: window.__lite?.steps?.() ?? '-', fundo: window.__lite?.background?.() ?? '-',
    }));
  }
  registerSW();
}

function offerContinue() {
  const saved = loadGame(bodies);
  const btn = $('#btn-continuar');
  if (saved && !saved.isComplete()) {
    btn.hidden = false;
    btn.textContent = `Continuar: ${saved.team.name} (${saved.caughtIds().length}/9) ▶`;
    btn.onclick = () => startGame(saved);
  } else {
    btn.hidden = true;
  }
}

function setupTeamScreen() {
  $('#team-name').value = team.name;
  const box = $('#team-colors');
  box.innerHTML = '';
  TEAM_COLORS.forEach((c, i) => {
    const b = document.createElement('button');
    b.style.background = c;
    b.setAttribute('aria-label', `Cor ${i + 1}`);
    b.className = c === team.color ? 'sel' : '';
    b.onclick = () => {
      team.color = c;
      box.querySelectorAll('button').forEach((x) => x.classList.toggle('sel', x === b));
    };
    box.appendChild(b);
  });
  document.querySelectorAll('#space-sizes .size').forEach((b) => {
    b.onclick = () => {
      diameter = Number(b.dataset.d);
      document.querySelectorAll('#space-sizes .size').forEach((x) => x.classList.toggle('sel', x === b));
    };
  });
}

function wireButtons() {
  document.querySelectorAll('[data-go]').forEach((b) => { b.onclick = () => showScreen(b.dataset.go.replace('s-', '')); });
  $('#btn-jogar').onclick = () => showScreen('equipa');
  $('#btn-comecar').onclick = () => {
    team.name = $('#team-name').value.trim() || TEAM_NAMES[0];
    clearGame();
    startGame(createGame({ team: { ...team }, diameter, bodies }));
  };
  $('#btn-sol').onclick = placeSun;
  $('#btn-apanhar').onclick = catchTarget;
  $('#btn-menu').onclick = () => {
    $('#menu-mode').textContent = `Modo: ${{ ar: 'AR completo', lite: 'AR leve', sim: 'simulação' }[mode] || '—'}`;
    $('#menu').hidden = !$('#menu').hidden;
  };
  $('#btn-menu-fechar').onclick = () => { $('#menu').hidden = true; };
  $('#btn-resol').onclick = () => { $('#menu').hidden = true; stopLoop(); showScreen('colocar'); };
  $('#btn-sair').onclick = () => { $('#menu').hidden = true; leaveGame(); };
  $('#btn-denovo').onclick = () => { clearGame(); offerContinue(); showScreen('equipa'); };
  $('#btn-copiar').onclick = async () => {
    const url = location.origin + location.pathname;
    try { await navigator.clipboard.writeText(url); toast('Link copiado! 📋'); } catch { toast(url, 4000); }
  };
  // Em AR, tocar nos botões não deve contar como "toque no mundo"
  $('#ui').addEventListener('beforexrselect', (e) => e.preventDefault());
}

// ---------- jogo ----------
async function startGame(g) {
  game = g;
  saveGame(game);
  orbits = buildSystem(bodies, game.diameter);
  system.build(bodies, orbits, bodyScaleFor(game.diameter));
  game.caughtIds().forEach((id) => system.hide(id));
  system.restartClock();
  if (isSim) {
    mode = 'sim';
  } else if (mode === 'lite') {
    // já está a correr (ex.: "Continuar" depois de sair) — nada a fazer
  } else if (chooseMode({ sim: false, arSupported: supportsAR, hasGyro, forceLite }) === 'ar') {
    try {
      await enterAR(scene);
      inAR = true;
      mode = 'ar';
      if (!(await waitForTracking(5000))) throw new Error('AR sem rastreio');
    } catch (e) {
      console.warn('AR completo falhou, a usar AR leve:', e);
      mode = 'switching'; // para o onExitAR não mandar para o início
      if (inAR) { try { await scene.exitVR(); } catch { /* já saiu */ } inAR = false; }
      mode = null;
      if (!(await tryLite())) return;
    }
  } else if (!(await tryLite())) {
    return;
  }
  showScreen('colocar');
  speak('Vai até ao centro do recreio e põe-te em cima do Sol.');
}

const COMPAT_WHY = {
  'sem-https': 'O link tem de começar por <b>https://</b>.',
  'sem-camara': 'Não conseguimos usar a câmara. Carreguem em <b>Permitir</b> quando o Chrome perguntar.',
  'sem-bussola': 'Este telemóvel não tem bússola. Usem outro telemóvel.',
  'sem-sensores': 'Este browser não deixa usar os sensores. Usem o <b>Chrome</b>.',
};

function showCompat(reason) {
  $('#compat-why').innerHTML = COMPAT_WHY[reason] || COMPAT_WHY['sem-sensores'];
  showScreen('compat');
}

/** Espera até o ARCore começar a seguir o telemóvel. */
function waitForTracking(ms) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const id = setInterval(() => {
      if (cam.components['tracking-watch']?.everTracked) { clearInterval(id); resolve(true); }
      else if (performance.now() - t0 > ms) { clearInterval(id); resolve(false); }
    }, 100);
  });
}

/** AR leve (câmara + bússola + passos). Devolve false e mostra o ecrã de compatibilidade se falhar. */
async function tryLite() {
  if (!window.isSecureContext) { showCompat('sem-https'); return false; }
  if (!liteAvailable()) { showCompat('sem-sensores'); return false; }
  try {
    await startLite({ video, cam });
    mode = 'lite';
    return true;
  } catch (e) {
    showCompat(e.message);
    return false;
  }
}

function placeSun() {
  const p = system.player();
  if (!p) return;
  system.setOrigin(p.x + system.origin.x, p.z + system.origin.z);
  showScreen('caca');
  lastState = null;
  if (game.caughtIds().length === 0) say('Anda, não corras! Olha à tua volta.', 'acenar');
  else say(`Já tens ${game.caughtIds().length} de 9. Continua!`, 'animar');
  startLoop();
}

function startLoop() {
  stopLoop();
  system.resume();
  loop = setInterval(update, TICK_MS);
  update();
}
function stopLoop() { clearInterval(loop); loop = null; }

function update() {
  if (!game || !system) return;
  const p = system.player();
  if (!p) return;
  const lost = cam.components['tracking-watch']?.lost;
  const caught = new Set(game.caughtIds());
  const near = nearestUncaught(p, orbits, caught, system.time());
  target = near;
  let state;
  if (lost) state = 'lost';
  else if (!near) state = 'far';
  else {
    const th = thresholdsFor(game.diameter);
    state = proximity(near.dist, Math.hypot(p.x, p.z), game.diameter / 2, th.catchM, th.nearM);
  }

  if (state !== lastState) onStateChange(state, near);
  lastState = state;
  system.highlight(near?.id, state === 'near' || state === 'catchable');

  const range = game.diameter / 2 + 1;
  const pos = system.positions();
  renderRadar(Object.entries(pos).map(([id, q]) => {
    const r = radarPoint(q, p, range);
    const bd = bodies.find((x) => x.id === id);
    return { ...r, sun: id === 'sol', color: bd.color, r: near && id === near.id ? 0.12 : 0.09 };
  }));

  const body = near && bodies.find((b) => b.id === near.id);
  renderHud({
    team: game.team,
    caughtIds: game.caughtIds(),
    bodies,
    totalStars: game.totalStars,
    state,
    guide: near && {
      name: body.name,
      steps: toSteps(near.dist),
      arrowDeg: ((near.bearing - p.heading) * 180) / Math.PI,
    },
  });
}

function onStateChange(state, near) {
  const name = near && bodies.find((b) => b.id === near.id)?.name;
  if (state === 'near') { sfx('perto'); vibrate(80); say(`Estás perto de ${name}!`, 'animar'); }
  if (state === 'catchable') {
    vibrate([60, 40, 60]);
    say(near.id === 'sol' ? 'Estás no Sol! Carrega em APANHAR!' : `Apanha ${name}, depressa!`, 'feliz');
  }
  if (state === 'out') say('Ei! Volta para o recreio!', 'preocupado');
  if (state === 'lost') say('Aponta para o chão, perdi-me!', 'preocupado');
  if (state === 'far' && lastState === 'out') say('Boa! Segue a seta amarela.', 'animar');
}

function catchTarget() {
  if (!target || lastState !== 'catchable') return;
  if (game.isCaught(target.id)) { toast('Já tens este! Procura outro 🔍'); return; }
  const id = target.id;
  const body = bodies.find((b) => b.id === id);
  stopLoop();
  system.pause();
  sfx('apanhar');
  vibrate(150);
  const question = game.catch(id);
  answering = false;
  renderQuestion({ body, question, onAnswer: (i) => onAnswer(id, i) });
  showScreen('pergunta');
  speak(`${body.fact} ${question.question}`);
}

function onAnswer(id, i) {
  if (answering || game.pendingId() !== id) return;
  const r = game.answer(i);
  markAnswer(i, r.correct);
  if (!r.correct) { sfx('errado'); vibrate(200); return; }
  answering = true;
  sfx('certo');
  confetti();
  saveGame(game);
  system.hide(id);
  setTimeout(() => {
    answering = false;
    if (game.isComplete()) return finish();
    showScreen('caca');
    say(`Boa! Ganhaste ${r.stars} ⭐. Já tens ${game.caughtIds().length} de 9!`, 'feliz');
    lastState = null;
    startLoop();
  }, 1500);
}

function finish() {
  stopLoop();
  renderEnd({ team: game.team, totalStars: game.totalStars, medal: game.medal(), bodies, caughtIds: game.caughtIds() });
  clearGame();
  if (inAR) { try { scene.exitVR(); } catch { /* já saiu */ } }
  if (mode === 'lite') { stopLite(video); mode = null; }
  showScreen('fim');
  sfx('festa');
  confetti();
  speak('Conseguiram! O Sistema Solar está completo. Obrigado, equipa!');
}

function leaveGame() {
  stopLoop();
  if (game) saveGame(game);
  if (inAR) { try { scene.exitVR(); } catch { /* já saiu */ } }
  if (mode === 'lite') { stopLite(video); mode = null; }
  offerContinue();
  showScreen('inicio');
}

function onExitAR() {
  inAR = false;
  if (mode !== 'ar') return; // saída nossa (ex.: troca para AR leve)
  if (!game || game.isComplete()) return;
  stopLoop();
  saveGame(game);
  offerContinue();
  showScreen('inicio');
}

function registerSW() {
  if ('serviceWorker' in navigator && !isSim && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

boot();
