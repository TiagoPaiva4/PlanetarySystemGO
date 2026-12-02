// Estado do jogo de uma equipa: capturas, perguntas e estrelas.

const MAX_STARS = 4;

class Game {
  constructor({ team, diameter, bodies, rng = Math.random }) {
    this.team = team;
    this.diameter = diameter;
    this.bodies = bodies;
    this.rng = rng;
    this.totalStars = 0;
    this.done = new Map(); // id -> estrelas ganhas
    this.pending = null; // { id, question, attempts }
  }

  _body(id) {
    const b = this.bodies.find((x) => x.id === id);
    if (!b) throw new Error(`corpo desconhecido: ${id}`);
    return b;
  }

  /** Apanha um corpo e devolve a pergunta sorteada (a mesma enquanto estiver pendente). */
  catch(id) {
    if (this.done.has(id)) throw new Error(`${id} já foi apanhado`);
    if (this.pending && this.pending.id === id) return this.pending.question;
    const qs = this._body(id).questions;
    const question = qs[Math.min(qs.length - 1, Math.floor(this.rng() * qs.length))];
    this.pending = { id, question, attempts: 0 };
    return question;
  }

  /** Responde à pergunta pendente. */
  answer(index) {
    const p = this.pending;
    if (!p) return { correct: false, stars: 0, done: true };
    if (index !== p.question.rightAnswer) {
      p.attempts += 1;
      return { correct: false, stars: 0, done: false };
    }
    const stars = Math.max(1, MAX_STARS - p.attempts);
    this.done.set(p.id, stars);
    this.totalStars += stars;
    this.pending = null;
    return { correct: true, stars, done: true };
  }

  isCaught(id) { return this.done.has(id); }
  caughtIds() { return [...this.done.keys()]; }
  isComplete() { return this.done.size === this.bodies.length; }
  pendingId() { return this.pending ? this.pending.id : null; }

  medal() {
    if (this.totalStars >= 30) return 'ouro';
    if (this.totalStars >= 20) return 'prata';
    return 'bronze';
  }

  toJSON() {
    return {
      v: 1,
      team: this.team,
      diameter: this.diameter,
      totalStars: this.totalStars,
      done: [...this.done.entries()],
    };
  }
}

export function createGame(opts) {
  return new Game(opts);
}

export function restoreGame(json, bodies, rng = Math.random) {
  const g = new Game({ team: json.team, diameter: json.diameter, bodies, rng });
  const ids = new Set(bodies.map((b) => b.id));
  for (const [id, stars] of json.done || []) if (ids.has(id)) g.done.set(id, stars);
  g.totalStars = [...g.done.values()].reduce((a, b) => a + b, 0);
  return g;
}
