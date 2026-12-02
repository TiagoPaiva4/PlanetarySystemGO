// Astro — mascote original: pequeno extraterrestre verde-água num fato de astronauta.

export const MOODS = ['acenar', 'feliz', 'pensar', 'animar', 'festa', 'preocupado'];

const SKIN = '#3ddc97';
const SKIN_DARK = '#25a873';
const SUIT = '#ffffff';
const SUIT_LINE = '#1d1b4b';
const ACCENT = '#ff8a3d';

// Braços: [ombro → mão] com a mão no fim. Coordenadas no viewBox 0 0 200 230.
const ARMS = {
  down: { l: 'M62 160 Q48 180 52 198', r: 'M138 160 Q152 180 148 198', lh: [52, 200], rh: [148, 200] },
  wave: { l: 'M62 160 Q48 180 52 198', r: 'M138 158 Q168 140 172 108', lh: [52, 200], rh: [172, 104] },
  up: { l: 'M62 158 Q32 140 28 108', r: 'M138 158 Q168 140 172 108', lh: [28, 104], rh: [172, 104] },
  chin: { l: 'M62 160 Q48 180 52 198', r: 'M138 160 Q140 150 118 136', lh: [52, 200], rh: [116, 134] },
  thumb: { l: 'M62 160 Q48 180 52 198', r: 'M138 160 Q166 162 168 136', lh: [52, 200], rh: [168, 132] },
};

const FACES = {
  acenar: { eyes: 'open', mouth: 'M86 104 Q100 118 114 104', brows: null, arms: 'wave' },
  feliz: { eyes: 'happy', mouth: 'M84 102 Q100 122 116 102 Z', brows: null, arms: 'down' },
  pensar: { eyes: 'up', mouth: 'M92 110 Q100 106 108 110', brows: 'M74 64 L90 60 M110 58 L126 64', arms: 'chin' },
  animar: { eyes: 'open', mouth: 'M84 102 Q100 120 116 102 Z', brows: 'M74 60 L90 57 M110 57 L126 60', arms: 'thumb' },
  festa: { eyes: 'happy', mouth: 'M82 100 Q100 126 118 100 Z', brows: null, arms: 'up' },
  preocupado: { eyes: 'open', mouth: 'M90 112 Q100 104 110 112', brows: 'M74 64 L90 57 M110 57 L126 64', arms: 'down' },
};

function eyes(kind) {
  if (kind === 'happy') {
    return `<path d="M72 84 Q82 72 92 84 M108 84 Q118 72 128 84" stroke="${SUIT_LINE}" stroke-width="5" fill="none" stroke-linecap="round"/>`;
  }
  const dy = kind === 'up' ? -5 : 0;
  return `
    <ellipse cx="82" cy="84" rx="12" ry="14" fill="#fff"/>
    <ellipse cx="118" cy="84" rx="12" ry="14" fill="#fff"/>
    <circle cx="84" cy="${86 + dy}" r="7" fill="${SUIT_LINE}"/>
    <circle cx="120" cy="${86 + dy}" r="7" fill="${SUIT_LINE}"/>
    <circle cx="86" cy="${83 + dy}" r="2.5" fill="#fff"/>
    <circle cx="122" cy="${83 + dy}" r="2.5" fill="#fff"/>`;
}

export function mascotSVG(mood) {
  const f = FACES[mood];
  if (!f) throw new Error(`humor desconhecido: ${mood}`);
  const a = ARMS[f.arms];
  const extra = mood === 'festa'
    ? `<g fill="${ACCENT}"><circle cx="20" cy="70" r="4"/><circle cx="180" cy="60" r="4"/><rect x="34" y="40" width="7" height="7" transform="rotate(20 37 43)" fill="#ffd23f"/><rect x="160" y="34" width="7" height="7" transform="rotate(-20 163 37)" fill="#ff5d8f"/></g>`
    : mood === 'pensar'
      ? `<g fill="#fff" stroke="${SUIT_LINE}" stroke-width="2"><circle cx="160" cy="40" r="6"/><circle cx="174" cy="24" r="9"/></g>`
      : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" data-mood="${mood}" role="img" aria-label="Astro">
  ${extra}
  <!-- antena -->
  <path d="M100 30 L100 14" stroke="${SKIN_DARK}" stroke-width="4" stroke-linecap="round"/>
  <circle cx="100" cy="11" r="7" fill="#ffd23f" stroke="${SUIT_LINE}" stroke-width="2"/>
  <!-- corpo / fato -->
  <path d="M62 150 Q60 210 76 214 L124 214 Q140 210 138 150 Z" fill="${SUIT}" stroke="${SUIT_LINE}" stroke-width="4" stroke-linejoin="round"/>
  <circle cx="100" cy="176" r="12" fill="${ACCENT}" stroke="${SUIT_LINE}" stroke-width="3"/>
  <path d="M100 168 L102.5 173.5 L108 174 L104 178 L105 184 L100 181 L95 184 L96 178 L92 174 L97.5 173.5 Z" fill="#fff"/>
  <rect x="76" y="210" width="18" height="14" rx="5" fill="${SUIT_LINE}"/>
  <rect x="106" y="210" width="18" height="14" rx="5" fill="${SUIT_LINE}"/>
  <!-- braços -->
  <path d="${a.l}" stroke="${SUIT}" stroke-width="16" fill="none" stroke-linecap="round"/>
  <path d="${a.r}" stroke="${SUIT}" stroke-width="16" fill="none" stroke-linecap="round"/>
  <circle cx="${a.lh[0]}" cy="${a.lh[1]}" r="9" fill="${SKIN}" stroke="${SUIT_LINE}" stroke-width="3"/>
  <circle cx="${a.rh[0]}" cy="${a.rh[1]}" r="9" fill="${SKIN}" stroke="${SUIT_LINE}" stroke-width="3"/>
  <!-- cabeça -->
  <ellipse cx="100" cy="88" rx="44" ry="40" fill="${SKIN}" stroke="${SUIT_LINE}" stroke-width="4"/>
  <ellipse cx="70" cy="102" rx="7" ry="4" fill="#ff8fab" opacity="0.7"/>
  <ellipse cx="130" cy="102" rx="7" ry="4" fill="#ff8fab" opacity="0.7"/>
  ${eyes(f.eyes)}
  ${f.brows ? `<path d="${f.brows}" stroke="${SUIT_LINE}" stroke-width="4" stroke-linecap="round"/>` : ''}
  <path d="${f.mouth}" stroke="${SUIT_LINE}" stroke-width="4" fill="${f.mouth.endsWith('Z') ? '#7a1f3d' : 'none'}" stroke-linecap="round" stroke-linejoin="round"/>
  <!-- capacete -->
  <circle cx="100" cy="88" r="62" fill="#bde7ff" fill-opacity="0.18" stroke="#8fd3ff" stroke-width="5"/>
  <path d="M60 60 Q72 40 96 34" stroke="#fff" stroke-width="6" fill="none" stroke-linecap="round" opacity="0.8"/>
</svg>`;
}
