import { restoreGame } from './game.js';

const KEY = 'psgo-kids-v1';

// localStorage pode não existir ou lançar (modo privado, WebView restrita): nunca rebentar o jogo.
function store() {
  try {
    return globalThis.localStorage || null;
  } catch {
    return null;
  }
}

export function saveGame(game) {
  try {
    store()?.setItem(KEY, JSON.stringify(game.toJSON()));
  } catch {
    /* sem gravação */
  }
}

export function loadGame(bodies) {
  try {
    const raw = store()?.getItem(KEY);
    if (!raw) return null;
    const json = JSON.parse(raw);
    if (json.v !== 1) return null;
    return restoreGame(json, bodies);
  } catch {
    return null;
  }
}

export function clearGame() {
  try {
    store()?.removeItem(KEY);
  } catch {
    /* nada */
  }
}
