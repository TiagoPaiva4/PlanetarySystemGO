// Sons gerados (sem ficheiros), vibração e voz em português.

let ctx = null;
function ac() {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq, start, dur, type = 'sine', gain = 0.18) {
  const c = ac();
  if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(gain, c.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + start);
  o.stop(c.currentTime + start + dur + 0.05);
}

const SOUNDS = {
  apanhar: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.18, 'triangle')); },
  certo: () => { tone(784, 0, 0.15, 'triangle'); tone(1047, 0.12, 0.3, 'triangle'); },
  errado: () => { tone(220, 0, 0.25, 'square', 0.08); },
  perto: () => { tone(880, 0, 0.08, 'sine', 0.1); },
  festa: () => { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, 0.22, 'triangle')); },
};

export function sfx(name) {
  try { SOUNDS[name]?.(); } catch { /* sem som */ }
}

export function vibrate(ms) {
  try { navigator.vibrate?.(ms); } catch { /* sem vibração */ }
}

let voice = null;
function pickVoice() {
  const vs = window.speechSynthesis?.getVoices?.() || [];
  voice = vs.find((v) => v.lang === 'pt-PT') || vs.find((v) => v.lang?.startsWith('pt')) || null;
}
if (typeof window !== 'undefined' && window.speechSynthesis) {
  pickVoice();
  window.speechSynthesis.onvoiceschanged = pickVoice;
}

export function speak(text) {
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'pt-PT';
    if (voice) u.voice = voice;
    u.rate = 0.95;
    u.pitch = 1.15;
    s.speak(u);
  } catch { /* sem voz */ }
}
