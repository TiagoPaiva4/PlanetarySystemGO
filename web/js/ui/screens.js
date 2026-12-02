// Ecrãs, HUD, pergunta e fim. Só mexe no DOM; não conhece regras do jogo.
import { mascotSVG } from './mascot.js';
import { speak } from './audio.js';

const $ = (s) => document.querySelector(s);

export function paintMascots(root = document) {
  root.querySelectorAll('[data-astro]').forEach((el) => {
    el.innerHTML = mascotSVG(el.dataset.astro);
  });
}

export function setMood(el, mood) {
  if (el.dataset.astro !== mood) {
    el.dataset.astro = mood;
    el.innerHTML = mascotSVG(mood);
  }
}

export function showScreen(id) {
  document.querySelectorAll('.screen').forEach((s) => s.classList.toggle('active', s.id === `s-${id}`));
}

/** Balão do Astro na caça. */
export function say(text, mood = 'animar') {
  $('#hunt-say').textContent = text;
  setMood(document.querySelector('#s-caca [data-astro]'), mood);
}

export function toast(text, ms = 1800) {
  const t = $('#toast');
  t.textContent = text;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => { t.hidden = true; }, ms);
}

export function confetti() {
  const box = $('#confetti');
  const colors = ['#ffd23f', '#ff4f8b', '#3a86ff', '#2ec27e', '#ffffff', '#ff8a3d'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('i');
    p.style.left = `${Math.random() * 100}%`;
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = `${Math.random() * 0.4}s`;
    p.style.animationDuration = `${1.2 + Math.random() * 0.9}s`;
    box.appendChild(p);
    setTimeout(() => p.remove(), 2600);
  }
}

function renderBook(el, bodies, caughtIds) {
  const got = new Set(caughtIds);
  el.innerHTML = bodies
    .map((b) => `<span class="dot${got.has(b.id) ? ' got' : ''}" title="${b.name}"${got.has(b.id) ? ` style="background-image:url(${b.texture})"` : ''}></span>`)
    .join('');
}

let lastBook = '';
/**
 * @param {{team, caughtIds:string[], bodies, totalStars:number,
 *   guide: {name:string, steps:number, arrowDeg:number, near:boolean}|null,
 *   state: 'out'|'catchable'|'near'|'far'|'lost'}} s
 */
export function renderHud(s) {
  $('#hud-team').textContent = s.team.name;
  $('#hud-team-dot').style.background = s.team.color;
  $('#hud-stars').textContent = String(s.totalStars);
  const key = s.caughtIds.join(',');
  if (key !== lastBook || !$('#hud-book').childElementCount) {
    renderBook($('#hud-book'), s.bodies, s.caughtIds);
    lastBook = key;
  }
  const guide = $('#guide');
  const out = s.state === 'out';
  const lost = s.state === 'lost';
  $('#banner-out').hidden = !out;
  $('#banner-lost').hidden = !lost;
  $('#btn-apanhar').hidden = s.state !== 'catchable';
  guide.hidden = !s.guide || out || lost || s.state === 'catchable';
  if (s.guide) {
    guide.classList.toggle('near', s.state === 'near');
    $('#guide-arrow').style.transform = `rotate(${s.guide.arrowDeg}deg)`;
    $('#guide-text').textContent = `${s.guide.name} · ${s.guide.steps} ${s.guide.steps === 1 ? 'passo' : 'passos'}`;
  }
}

/** Mostra a pergunta; onAnswer(i) é chamado por cada toque. */
export function renderQuestion({ body, question, onAnswer }) {
  $('#q-img').src = body.texture;
  $('#q-name').textContent = body.name;
  $('#q-fact').textContent = body.fact;
  $('#q-text').textContent = question.question;
  $('#q-feedback').textContent = '';
  setMood(document.querySelector('#s-pergunta [data-astro]'), 'feliz');
  const box = $('#answers');
  box.innerHTML = '';
  question.answers.forEach((a, i) => {
    const b = document.createElement('button');
    b.dataset.i = String(i);
    b.textContent = a;
    b.addEventListener('click', () => onAnswer(i));
    box.appendChild(b);
  });
  $('#btn-ouvir').onclick = () =>
    speak(`${question.question} ${question.answers.map((a, i) => `${['Triângulo', 'Círculo', 'Quadrado', 'Losango'][i]}: ${a}.`).join(' ')}`);
}

export function markAnswer(i, correct) {
  const b = document.querySelector(`#answers button[data-i="${i}"]`);
  if (!b) return;
  b.classList.add(correct ? 'right' : 'wrong');
  if (!correct) b.disabled = true;
  else document.querySelectorAll('#answers button').forEach((x) => { x.disabled = true; });
  const fb = $('#q-feedback');
  const astro = document.querySelector('#s-pergunta [data-astro]');
  if (correct) {
    fb.textContent = 'Boa! Acertaste! 🎉';
    setMood(astro, 'festa');
  } else {
    fb.textContent = ['Quase! Tenta outra vez 💪', 'Não desistas! Tu consegues!', 'Hmm… pensa bem!'][Math.floor(Math.random() * 3)];
    setMood(astro, 'animar');
  }
}

export function renderEnd({ team, totalStars, medal, bodies, caughtIds }) {
  $('#end-team').textContent = team.name;
  $('#end-stars').textContent = String(totalStars);
  const m = $('#end-medal');
  m.dataset.medal = medal;
  m.textContent = { ouro: '🥇', prata: '🥈', bronze: '🥉' }[medal];
  renderBook($('#end-book'), bodies, caughtIds);
}

/** points: [{x, y, color, r, caught?, sun?}] em coordenadas do radar (-1..1). */
export function renderRadar(points) {
  const el = document.querySelector('#radar');
  if (!el) return;
  const rings = '<circle r="1" fill="none" stroke="rgba(255,255,255,.25)" stroke-width=".02"/>'
    + '<circle r=".5" fill="none" stroke="rgba(255,255,255,.18)" stroke-width=".02"/>';
  const dots = points.map((p) => p.sun
    ? `<circle cx="${p.x.toFixed(3)}" cy="${p.y.toFixed(3)}" r=".13" fill="#ffd23f" stroke="#1d1b4b" stroke-width=".03"/>`
    : `<circle cx="${p.x.toFixed(3)}" cy="${p.y.toFixed(3)}" r="${p.r}" fill="${p.color}" stroke="#fff" stroke-width=".03"/>`).join('');
  const me = '<path d="M0 -.14 L.1 .1 L0 .05 L-.1 .1 Z" fill="#fff" stroke="#1d1b4b" stroke-width=".03"/>';
  el.innerHTML = rings + dots + me;
}
