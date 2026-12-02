// Painel de diagnóstico (?debug=1): mostra o que o telemóvel está realmente a fazer.
export function startDebug(getInfo) {
  const box = document.createElement('pre');
  box.id = 'debug';
  box.style.cssText = 'position:fixed;left:6px;right:6px;bottom:6px;z-index:99;margin:0;padding:8px;'
    + 'background:rgba(0,0,0,.78);color:#0f0;font:12px/1.35 monospace;white-space:pre-wrap;pointer-events:none;border-radius:8px';
  document.body.appendChild(box);
  const errors = [];
  window.addEventListener('error', (e) => errors.push(String(e.message)));
  window.addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)));
  const origWarn = console.warn;
  console.warn = (...a) => { errors.push(a.map(String).join(' ')); origWarn(...a); };
  setInterval(() => {
    const v = document.querySelector('#camfeed');
    const tr = v?.srcObject?.getVideoTracks?.()[0];
    const scene = document.querySelector('a-scene');
    const r = scene?.renderer;
    let gl = '';
    try { const at = r.getContext().getContextAttributes(); gl = `alpha=${at.alpha} clearAlpha=${r.getClearAlpha()}`; } catch { gl = '?'; }
    const canvas = scene?.canvas;
    const cs = canvas ? getComputedStyle(canvas) : null;
    const top = document.elementFromPoint(innerWidth / 2, innerHeight / 2);
    const lines = [
      ...Object.entries(getInfo()).map(([k, val]) => `${k}: ${val}`),
      `video: hidden=${v?.hidden} ready=${v?.readyState} ${v?.videoWidth}x${v?.videoHeight} paused=${v?.paused} display=${v && getComputedStyle(v).display} z=${v && getComputedStyle(v).zIndex}`,
      `track: ${tr ? `${tr.label || '(sem nome)'} state=${tr.readyState} muted=${tr.muted} enabled=${tr.enabled}` : 'nenhuma'}`,
      `canvas: z=${cs?.zIndex} bg=${cs?.backgroundColor} ${gl}`,
      `no centro: ${top ? top.tagName.toLowerCase() + (top.id ? '#' + top.id : '') + (top.className && typeof top.className === 'string' ? '.' + top.className.split(' ').join('.') : '') : '-'}`,
      `ua: ${navigator.userAgent.replace(/.*Android/, 'Android').slice(0, 60)}`,
      ...(errors.length ? ['erros: ' + errors.slice(-3).join(' | ')] : []),
    ];
    box.textContent = lines.join('\n');
  }, 500);
}
