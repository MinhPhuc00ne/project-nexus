import crypto from 'node:crypto';

export const RENDERER_VERSION = '2026-12-01-v1';

const PALETTES = {
  obsidian: {
    bg1: '#0f172a',
    bg2: '#1e293b',
    accent: '#f59e0b',
    soft: '#38bdf8',
    metal: '#cbd5e1',
    dark: '#020617',
    light: '#f8fafc',
  },
  cobalt: {
    bg1: '#172554',
    bg2: '#1d4ed8',
    accent: '#60a5fa',
    soft: '#38bdf8',
    metal: '#e2e8f0',
    dark: '#0b132b',
    light: '#eff6ff',
  },
  slate: {
    bg1: '#1e293b',
    bg2: '#334155',
    accent: '#94a3b8',
    soft: '#38bdf8',
    metal: '#e2e8f0',
    dark: '#0f172a',
    light: '#f1f5f9',
  },
  indigo: {
    bg1: '#1e1b4b',
    bg2: '#3730a3',
    accent: '#818cf8',
    soft: '#22d3ee',
    metal: '#e0e7ff',
    dark: '#0f0e29',
    light: '#eef2ff',
  },
  gold: {
    bg1: '#1c1917',
    bg2: '#44403c',
    accent: '#fbbf24',
    soft: '#fde68a',
    metal: '#f59e0b',
    dark: '#0c0a09',
    light: '#fffbeb',
  },
  sapphire: {
    bg1: '#082f49',
    bg2: '#0369a1',
    accent: '#38bdf8',
    soft: '#bae6fd',
    metal: '#e0f2fe',
    dark: '#041b2d',
    light: '#f0f9ff',
  },
  charcoal: {
    bg1: '#18181b',
    bg2: '#27272a',
    accent: '#f43f5e',
    soft: '#a1a1aa',
    metal: '#d4d4d8',
    dark: '#09090b',
    light: '#fafafa',
  },
  crimson: {
    bg1: '#450a0a',
    bg2: '#991b1b',
    accent: '#fb7185',
    soft: '#fda4af',
    metal: '#fecdd3',
    dark: '#220505',
    light: '#fff1f2',
  },
  cyan: {
    bg1: '#083344',
    bg2: '#0e7490',
    accent: '#22d3ee',
    soft: '#67e8f9',
    metal: '#cffafe',
    dark: '#041b24',
    light: '#ecfeff',
  },
  teal: {
    bg1: '#042f2e',
    bg2: '#0f766e',
    accent: '#2dd4bf',
    soft: '#99f6e4',
    metal: '#ccfbf1',
    dark: '#021a19',
    light: '#f0fdfa',
  },
  walnut: {
    bg1: '#27170e',
    bg2: '#5c3317',
    accent: '#d97706',
    soft: '#fcd34d',
    metal: '#b45309',
    dark: '#140b06',
    light: '#fef3c7',
  },
  amber: {
    bg1: '#451a03',
    bg2: '#92400e',
    accent: '#fbbf24',
    soft: '#fde68a',
    metal: '#f59e0b',
    dark: '#210c01',
    light: '#fffbeb',
  },
  cognac: {
    bg1: '#3b1c0a',
    bg2: '#7c2d12',
    accent: '#fb923c',
    soft: '#fdba74',
    metal: '#ea580c',
    dark: '#1c0c04',
    light: '#fff7ed',
  },
  jade: {
    bg1: '#022c22',
    bg2: '#065f46',
    accent: '#34d399',
    soft: '#a7f3d0',
    metal: '#6ee7b7',
    dark: '#011913',
    light: '#ecfdf5',
  },
  porcelain: {
    bg1: '#172554',
    bg2: '#1e40af',
    accent: '#93c5fd',
    soft: '#dbeafe',
    metal: '#f8fafc',
    dark: '#0c1638',
    light: '#ffffff',
  },
  brass: {
    bg1: '#292524',
    bg2: '#57534e',
    accent: '#eab308',
    soft: '#fef08a',
    metal: '#ca8a04',
    dark: '#141211',
    light: '#fefce8',
  },
  terracotta: {
    bg1: '#431407',
    bg2: '#9a3412',
    accent: '#fb923c',
    soft: '#fed7aa',
    metal: '#fdba74',
    dark: '#220a03',
    light: '#fff7ed',
  },
  vermilion: {
    bg1: '#3b0712',
    bg2: '#881337',
    accent: '#fbbf24',
    soft: '#fda4af',
    metal: '#f59e0b',
    dark: '#1d0308',
    light: '#fff1f2',
  },
  bronze: {
    bg1: '#261b12',
    bg2: '#523a28',
    accent: '#d4a373',
    soft: '#faedcd',
    metal: '#bc6c25',
    dark: '#120d09',
    light: '#fefae0',
  },
  racing: {
    bg1: '#111827',
    bg2: '#7f1d1d',
    accent: '#ef4444',
    soft: '#fca5a5',
    metal: '#e5e7eb',
    dark: '#030712',
    light: '#f9fafb',
  },
  titanium: {
    bg1: '#1f2937',
    bg2: '#4b5563',
    accent: '#93c5fd',
    soft: '#d1d5db',
    metal: '#e5e7eb',
    dark: '#0f172a',
    light: '#f9fafb',
  },
  emerald: {
    bg1: '#064e3b',
    bg2: '#047857',
    accent: '#6ee7b7',
    soft: '#d1fae5',
    metal: '#34d399',
    dark: '#022c22',
    light: '#ecfdf5',
  },
  rose: {
    bg1: '#4c0519',
    bg2: '#9f1239',
    accent: '#fda4af',
    soft: '#ffe4e6',
    metal: '#fb7185',
    dark: '#25020c',
    light: '#fff1f2',
  },
};

function getPalette(name) {
  return PALETTES[name] || PALETTES.indigo;
}

function escapeHtml(text) {
  return String(text || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function seedShift(key) {
  const digest = crypto.createHash('sha256').update(String(key)).digest();
  return {
    angle: (digest[0] % 24) - 12,
    hueOffset: digest[1] % 36,
    scale: 0.94 + (digest[2] % 12) * 0.01,
  };
}

function renderLaptopSvg(p) {
  return `<g transform="translate(100,90)">
    <rect x="65" y="15" width="370" height="230" rx="16" fill="${p.dark}" stroke="${p.metal}" stroke-width="5"/>
    <rect x="80" y="30" width="340" height="196" rx="8" fill="url(#accentGrad)"/>
    <circle cx="250" cy="128" r="56" fill="rgba(255,255,255,0.14)"/>
    <path d="M210 148 L250 96 L290 148 Z" fill="${p.light}" opacity="0.88"/>
    <path d="M35 255 L465 255 L490 282 Q492 292 478 292 L22 292 Q8 292 10 282 Z" fill="${p.metal}"/>
    <rect x="200" y="261" width="100" height="12" rx="6" fill="${p.bg2}" opacity="0.55"/>
  </g>`;
}

function renderPhoneSvg(p) {
  return `<g transform="translate(215,40)">
    <rect x="0" y="0" width="270" height="400" rx="38" fill="${p.dark}" stroke="${p.metal}" stroke-width="6"/>
    <rect x="14" y="14" width="242" height="372" rx="28" fill="url(#accentGrad)"/>
    <rect x="95" y="24" width="80" height="18" rx="9" fill="${p.dark}"/>
    <circle cx="135" cy="195" r="68" fill="rgba(255,255,255,0.18)"/>
    <circle cx="135" cy="195" r="36" fill="${p.light}" opacity="0.25"/>
    <g transform="translate(198,28)">
      <rect x="0" y="0" width="46" height="58" rx="14" fill="rgba(15,23,42,0.55)" stroke="${p.metal}" stroke-width="2"/>
      <circle cx="15" cy="17" r="8" fill="${p.dark}" stroke="${p.soft}" stroke-width="2"/>
      <circle cx="15" cy="40" r="8" fill="${p.dark}" stroke="${p.soft}" stroke-width="2"/>
      <circle cx="33" cy="29" r="7" fill="${p.dark}" stroke="${p.accent}" stroke-width="2"/>
    </g>
  </g>`;
}

function renderWatchSvg(p, shift) {
  const hourDeg = -45 + shift.angle * 3;
  const minDeg = 60 + shift.angle * 5;
  return `<g transform="translate(350,235)">
    <rect x="-54" y="-210" width="108" height="420" rx="18" fill="${p.dark}" stroke="${p.metal}" stroke-width="4"/>
    <rect x="-40" y="-195" width="80" height="390" rx="10" fill="${p.bg2}" opacity="0.7"/>
    <rect x="116" y="-20" width="22" height="40" rx="6" fill="${p.metal}"/>
    <circle cx="0" cy="0" r="126" fill="${p.metal}" stroke="${p.accent}" stroke-width="6"/>
    <circle cx="0" cy="0" r="110" fill="${p.dark}"/>
    <circle cx="0" cy="0" r="98" fill="none" stroke="${p.soft}" stroke-width="1.5" stroke-dasharray="4 10"/>
    <circle cx="0" cy="0" r="76" fill="none" stroke="${p.accent}" stroke-width="1" opacity="0.6"/>
    <g stroke="${p.light}" stroke-width="4" stroke-linecap="round">
      <line x1="0" y1="-94" x2="0" y2="-80"/>
      <line x1="94" y1="0" x2="80" y2="0"/>
      <line x1="0" y1="94" x2="0" y2="80"/>
      <line x1="-94" y1="0" x2="-80" y2="0"/>
    </g>
    <line x1="0" y1="0" x2="0" y2="-56" stroke="${p.light}" stroke-width="7" stroke-linecap="round" transform="rotate(${hourDeg})"/>
    <line x1="0" y1="0" x2="0" y2="-82" stroke="${p.accent}" stroke-width="4.5" stroke-linecap="round" transform="rotate(${minDeg})"/>
    <circle cx="0" cy="0" r="9" fill="${p.accent}"/>
  </g>`;
}

function renderJewelrySvg(p) {
  return `<g transform="translate(350,245)">
    <ellipse cx="0" cy="52" rx="112" ry="96" fill="none" stroke="${p.metal}" stroke-width="24"/>
    <ellipse cx="0" cy="52" rx="112" ry="96" fill="none" stroke="${p.soft}" stroke-width="4" opacity="0.5"/>
    <polygon points="0,-165 78,-98 46,-28 -46,-28 -78,-98" fill="url(#accentGrad)" stroke="${p.light}" stroke-width="4"/>
    <polygon points="0,-165 38,-98 0,-28 -38,-98" fill="rgba(255,255,255,0.45)"/>
    <line x1="-78" y1="-98" x2="78" y2="-98" stroke="${p.light}" stroke-width="2.5"/>
    <circle cx="-55" cy="-140" r="5" fill="${p.light}"/>
    <circle cx="66" cy="-126" r="4" fill="${p.soft}"/>
  </g>`;
}

function renderDiamondSvg(p) {
  return `<g transform="translate(350,240)">
    <polygon points="-110,-48 110,-48 160,12 0,165 -160,12" fill="url(#accentGrad)" stroke="${p.light}" stroke-width="4"/>
    <polygon points="-70,-48 70,-48 92,12 0,165 -92,12" fill="rgba(255,255,255,0.28)"/>
    <polygon points="0,-48 45,12 0,165 -45,12" fill="rgba(255,255,255,0.22)"/>
    <line x1="-160" y1="12" x2="160" y2="12" stroke="${p.light}" stroke-width="3"/>
    <circle cx="-90" cy="-95" r="7" fill="${p.light}" opacity="0.8"/>
    <circle cx="115" cy="-78" r="5" fill="${p.soft}" opacity="0.85"/>
  </g>`;
}

function renderCameraSvg(p) {
  return `<g transform="translate(135,105)">
    <rect x="20" y="45" width="390" height="230" rx="26" fill="${p.dark}" stroke="${p.metal}" stroke-width="5"/>
    <path d="M135 45 L165 10 L265 10 L295 45 Z" fill="${p.bg2}" stroke="${p.metal}" stroke-width="4"/>
    <rect x="52" y="24" width="54" height="21" rx="6" fill="${p.metal}"/>
    <circle cx="240" cy="160" r="88" fill="${p.bg2}" stroke="${p.metal}" stroke-width="8"/>
    <circle cx="240" cy="160" r="64" fill="${p.dark}" stroke="${p.accent}" stroke-width="3"/>
    <circle cx="240" cy="160" r="38" fill="url(#accentGrad)" opacity="0.85"/>
    <circle cx="222" cy="142" r="12" fill="${p.light}" opacity="0.65"/>
    <rect x="352" y="74" width="32" height="16" rx="5" fill="${p.accent}"/>
  </g>`;
}

function renderAudioSvg(p) {
  return `<g transform="translate(350,245)">
    <path d="M-135,20 C-135,-135 135,-135 135,20" fill="none" stroke="${p.metal}" stroke-width="20" stroke-linecap="round"/>
    <path d="M-135,20 C-135,-135 135,-135 135,20" fill="none" stroke="${p.accent}" stroke-width="6" stroke-linecap="round"/>
    <rect x="-165" y="10" width="66" height="126" rx="30" fill="${p.dark}" stroke="${p.metal}" stroke-width="6"/>
    <rect x="99" y="10" width="66" height="126" rx="30" fill="${p.dark}" stroke="${p.metal}" stroke-width="6"/>
    <circle cx="-132" cy="73" r="22" fill="${p.accent}" opacity="0.85"/>
    <circle cx="132" cy="73" r="22" fill="${p.accent}" opacity="0.85"/>
  </g>`;
}

function pickKeyColor(row, col, p) {
  if ((row + col) % 5 === 0) return p.accent;
  if (col === 0 || col === 11) return p.soft;
  return p.light;
}

function renderKeyboardSvg(p) {
  const rows = [0, 1, 2, 3]
    .map((row) =>
      Array.from({ length: 12 }, (_, col) => {
        const fill = pickKeyColor(row, col, p);
        return `<rect x="${32 + col * 38}" y="${36 + row * 38}" width="32" height="30" rx="6" fill="${fill}" opacity="0.92"/>`;
      }).join(''),
    )
    .join('');
  return `<g transform="translate(95,120)">
    <rect x="0" y="0" width="510" height="225" rx="20" fill="${p.dark}" stroke="${p.metal}" stroke-width="6"/>
    ${rows}
    <rect x="146" y="188" width="218" height="26" rx="6" fill="${p.accent}"/>
    <circle cx="468" cy="22" r="10" fill="${p.metal}"/>
  </g>`;
}

function renderDeskgearSvg(p) {
  return `<g transform="translate(115,90)">
    <rect x="20" y="210" width="430" height="36" rx="10" fill="${p.metal}" stroke="${p.accent}" stroke-width="3"/>
    <rect x="65" y="246" width="38" height="44" rx="4" fill="${p.dark}"/>
    <rect x="367" y="246" width="38" height="44" rx="4" fill="${p.dark}"/>
    <rect x="125" y="32" width="220" height="145" rx="14" fill="${p.dark}" stroke="${p.metal}" stroke-width="5"/>
    <rect x="142" y="48" width="186" height="112" rx="6" fill="url(#accentGrad)"/>
    <ellipse cx="385" cy="175" rx="34" ry="48" fill="${p.dark}" stroke="${p.accent}" stroke-width="4"/>
  </g>`;
}

function renderSneakerSvg(p) {
  return `<g transform="translate(115,125)">
    <path d="M40,185 L95,70 L185,110 L275,70 L390,145 Q430,175 415,205 L35,205 Q15,205 40,185 Z" fill="url(#accentGrad)" stroke="${p.light}" stroke-width="5"/>
    <path d="M24,205 L430,205 L438,236 Q438,248 418,248 L36,248 Q16,248 24,205 Z" fill="${p.light}"/>
    <path d="M125,135 L205,175 L295,120" fill="none" stroke="${p.light}" stroke-width="10" stroke-linecap="round"/>
    <line x1="190" y1="95" x2="235" y2="115" stroke="${p.light}" stroke-width="6" stroke-linecap="round"/>
    <line x1="215" y1="80" x2="260" y2="100" stroke="${p.light}" stroke-width="6" stroke-linecap="round"/>
  </g>`;
}

function renderBagSvg(p) {
  return `<g transform="translate(185,75)">
    <path d="M105,95 C105,15 225,15 225,95" fill="none" stroke="${p.metal}" stroke-width="16" stroke-linecap="round"/>
    <path d="M35,95 L295,95 L322,315 Q325,335 302,335 L28,335 Q5,335 8,315 Z" fill="url(#accentGrad)" stroke="${p.light}" stroke-width="4"/>
    <rect x="135" y="135" width="60" height="44" rx="8" fill="${p.dark}" stroke="${p.metal}" stroke-width="4"/>
    <circle cx="165" cy="157" r="7" fill="${p.accent}"/>
  </g>`;
}

function renderCeramicSvg(p) {
  return `<g transform="translate(350,245)">
    <path d="M-42,-170 L42,-170 L32,-125 C105,-80 120,45 64,158 L-64,158 C-120,45 -105,-80 -32,-125 Z" fill="url(#accentGrad)" stroke="${p.light}" stroke-width="4"/>
    <ellipse cx="0" cy="-170" rx="44" ry="12" fill="${p.dark}" stroke="${p.light}" stroke-width="3"/>
    <path d="M-68,-15 Q0,18 68,-15" fill="none" stroke="${p.light}" stroke-width="4" opacity="0.75"/>
    <path d="M-76,45 Q0,85 76,45" fill="none" stroke="${p.soft}" stroke-width="4" opacity="0.8"/>
    <circle cx="0" cy="18" r="26" fill="none" stroke="${p.light}" stroke-width="3" opacity="0.85"/>
  </g>`;
}

function renderDecorSvg(p) {
  return `<g transform="translate(350,245)">
    <polygon points="-105,-35 105,-35 65,-145 -65,-145" fill="url(#accentGrad)" stroke="${p.light}" stroke-width="4"/>
    <rect x="-12" y="-35" width="24" height="165" fill="${p.metal}"/>
    <ellipse cx="0" cy="138" rx="85" ry="20" fill="${p.dark}" stroke="${p.metal}" stroke-width="4"/>
    <ellipse cx="0" cy="20" rx="135" ry="60" fill="${p.soft}" opacity="0.16"/>
  </g>`;
}

function renderPaintingSvg(p) {
  return `<g transform="translate(150,70)">
    <rect x="0" y="0" width="400" height="310" rx="8" fill="${p.metal}" stroke="${p.accent}" stroke-width="8"/>
    <rect x="26" y="26" width="348" height="258" fill="${p.dark}"/>
    <circle cx="285" cy="95" r="42" fill="${p.accent}"/>
    <path d="M26,230 Q120,130 210,195 T374,160 L374,284 L26,284 Z" fill="url(#accentGrad)" opacity="0.88"/>
    <path d="M26,255 Q150,185 255,235 T374,215 L374,284 L26,284 Z" fill="${p.soft}" opacity="0.45"/>
  </g>`;
}

function renderSculptureSvg(p) {
  return `<g transform="translate(350,245)">
    <rect x="-85" y="115" width="170" height="46" rx="8" fill="${p.dark}" stroke="${p.metal}" stroke-width="4"/>
    <path d="M-25,115 C-55,35 -75,-45 -20,-130 C15,-185 75,-125 45,-50 C25,5 40,65 25,115 Z" fill="url(#accentGrad)" stroke="${p.light}" stroke-width="4"/>
    <circle cx="8" cy="-105" r="24" fill="${p.soft}" opacity="0.5"/>
  </g>`;
}

function renderVehicleSvg(p) {
  return `<g transform="translate(80,125)">
    <path d="M40,145 L110,135 L195,72 L365,72 L455,130 L510,145 Q528,165 512,188 L35,188 Q18,170 40,145 Z" fill="url(#accentGrad)" stroke="${p.light}" stroke-width="4"/>
    <path d="M185,84 L350,84 L415,126 L138,126 Z" fill="${p.dark}" opacity="0.85"/>
    <circle cx="135" cy="190" r="48" fill="${p.dark}" stroke="${p.metal}" stroke-width="8"/>
    <circle cx="135" cy="190" r="22" fill="${p.metal}"/>
    <circle cx="405" cy="190" r="48" fill="${p.dark}" stroke="${p.metal}" stroke-width="8"/>
    <circle cx="405" cy="190" r="22" fill="${p.metal}"/>
  </g>`;
}

function renderHeritageSvg(p) {
  return `<g transform="translate(350,245)">
    <circle cx="0" cy="0" r="142" fill="url(#accentGrad)" stroke="${p.light}" stroke-width="6"/>
    <circle cx="0" cy="0" r="116" fill="none" stroke="${p.dark}" stroke-width="4" stroke-dasharray="8 6"/>
    <rect x="-42" y="-42" width="84" height="84" rx="8" fill="${p.dark}" stroke="${p.light}" stroke-width="4"/>
    <circle cx="0" cy="-86" r="10" fill="${p.light}"/>
    <circle cx="0" cy="86" r="10" fill="${p.light}"/>
    <circle cx="-86" cy="0" r="10" fill="${p.light}"/>
    <circle cx="86" cy="0" r="10" fill="${p.light}"/>
  </g>`;
}

function getKindSvg(kind, p, shift) {
  const map = {
    laptop: () => renderLaptopSvg(p),
    phone: () => renderPhoneSvg(p),
    watch: () => renderWatchSvg(p, shift),
    jewelry: () => renderJewelrySvg(p),
    diamond: () => renderDiamondSvg(p),
    camera: () => renderCameraSvg(p),
    audio: () => renderAudioSvg(p),
    keyboard: () => renderKeyboardSvg(p),
    deskgear: () => renderDeskgearSvg(p),
    sneaker: () => renderSneakerSvg(p),
    bag: () => renderBagSvg(p),
    ceramic: () => renderCeramicSvg(p),
    decor: () => renderDecorSvg(p),
    painting: () => renderPaintingSvg(p),
    sculpture: () => renderSculptureSvg(p),
    vehicle: () => renderVehicleSvg(p),
    heritage: () => renderHeritageSvg(p),
  };
  return (map[kind] || map.watch)();
}

function wrapHtmlDocument(width, height, body) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    *{box-sizing:border-box;margin:0;padding:0;font-family:'Segoe UI',Inter,Arial,sans-serif;}
    body{width:${width}px;height:${height}px;overflow:hidden;}
  </style></head><body>${body}</body></html>`;
}

export function renderCategoryHtml(spec) {
  const p = getPalette(spec.palette);
  const shift = seedShift(spec.slug);
  const svg = getKindSvg(spec.visualKind, p, shift);
  const body = `<div style="width:600px;height:600px;background:radial-gradient(circle at 30% 25%,${p.bg2},${p.bg1} 72%,${p.dark});display:flex;align-items:center;justify-content:center;position:relative;">
    <svg width="600" height="600" viewBox="0 0 700 500">
      <defs>
        <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${p.accent}"/><stop offset="100%" stop-color="${p.soft}"/>
        </linearGradient>
      </defs>
      <circle cx="350" cy="245" r="205" fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.14)" stroke-width="2"/>
      <ellipse cx="350" cy="435" rx="190" ry="26" fill="rgba(0,0,0,0.42)"/>
      <g transform="translate(350,245) scale(${shift.scale}) translate(-350,-245)">${svg}</g>
    </svg>
  </div>`;
  return wrapHtmlDocument(600, 600, body);
}

function getProductViewMeta(viewIndex, shift, p) {
  if (viewIndex === 1) {
    return {
      scale: 1.24,
      rot: -8 + shift.angle * 0.4,
      badgeText: 'MACRO DETAIL',
      extraOverlay: `<circle cx="500" cy="365" r="245" fill="none" stroke="${p.soft}" stroke-width="2" stroke-dasharray="10 8" opacity="0.45"/>`,
    };
  }
  if (viewIndex === 2) {
    return {
      scale: 0.86,
      rot: 4,
      badgeText: 'COLLECTOR ARCHIVE',
      extraOverlay: `<rect x="115" y="65" width="770" height="610" rx="28" fill="rgba(255,255,255,0.04)" stroke="${p.metal}" stroke-width="2" opacity="0.5"/>`,
    };
  }
  return { scale: shift.scale, rot: 0, badgeText: 'STUDIO EDITION', extraOverlay: '' };
}

export function renderProductOrLotHtml(spec, viewIndex) {
  const p = getPalette(spec.palette);
  const shift = seedShift(`${spec.key}:${viewIndex}`);
  const svg = getKindSvg(spec.visualKind, p, shift);
  const { scale, rot, badgeText, extraOverlay } = getProductViewMeta(viewIndex, shift, p);

  const body = `<div style="width:1000px;height:750px;background:radial-gradient(circle at 50% 35%,${p.bg2},${p.bg1} 68%,${p.dark});position:relative;overflow:hidden;">
    <svg width="1000" height="750" viewBox="0 0 1000 750">
      <defs>
        <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${p.accent}"/><stop offset="100%" stop-color="${p.soft}"/>
        </linearGradient>
      </defs>
      ${extraOverlay}
      <ellipse cx="500" cy="615" rx="280" ry="38" fill="rgba(0,0,0,0.48)"/>
      <g transform="translate(500,365) rotate(${rot}) scale(${scale * 1.15}) translate(-350,-245)">
        ${svg}
      </g>
    </svg>
    <div style="position:absolute;left:34px;bottom:28px;right:34px;display:flex;justify-content:space-between;align-items:center;padding:12px 18px;border-radius:14px;background:rgba(15,23,42,0.58);border:1px solid rgba(255,255,255,0.14);color:${p.light};">
      <span style="font-size:15px;font-weight:700;letter-spacing:0.06em;">${escapeHtml(spec.title).slice(0, 62)}</span>
      <span style="font-size:12px;font-weight:700;letter-spacing:0.14em;color:${p.accent};">${badgeText}</span>
    </div>
  </div>`;
  return wrapHtmlDocument(1000, 750, body);
}

export function renderAvatarHtml(spec, isShop) {
  const p = getPalette(spec.palette);
  const words = String(spec.label || 'NX')
    .trim()
    .split(/\s+/);
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
      : words[0].slice(0, 2).toUpperCase();
  const centerShape = isShop
    ? `<polygon points="200,52 325,112 308,266 200,342 92,266 75,112" fill="rgba(15,23,42,0.55)" stroke="${p.accent}" stroke-width="6"/>`
    : `<circle cx="200" cy="200" r="144" fill="rgba(15,23,42,0.45)" stroke="${p.soft}" stroke-width="5"/>`;

  const body = `<div style="width:400px;height:400px;background:linear-gradient(135deg,${p.bg2},${p.bg1} 70%,${p.dark});position:relative;display:flex;align-items:center;justify-content:center;">
    <svg width="400" height="400" viewBox="0 0 400 400" style="position:absolute;inset:0;">
      ${centerShape}
      <circle cx="200" cy="200" r="168" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="2" stroke-dasharray="6 8"/>
    </svg>
    <div style="position:relative;text-align:center;color:${p.light};">
      <div style="font-size:96px;font-weight:800;letter-spacing:0.04em;">${escapeHtml(initials)}</div>
      <div style="font-size:16px;font-weight:700;letter-spacing:0.18em;color:${p.accent};margin-top:6px;">${isShop ? 'OFFICIAL SHOP' : 'VERIFIED'}</div>
    </div>
  </div>`;
  return wrapHtmlDocument(400, 400, body);
}

export function renderAuctionSessionHtml(spec) {
  const p = getPalette(spec.palette);
  const shift = seedShift(spec.sessionKey);
  const svg = getKindSvg(spec.visualKind, p, shift);
  const body = `<div style="width:1200px;height:675px;background:radial-gradient(circle at 72% 45%,${p.bg2},${p.bg1} 64%,${p.dark});position:relative;display:flex;align-items:center;padding:56px 68px;color:${p.light};">
    <div style="width:52%;z-index:2;">
      <div style="display:inline-block;padding:8px 16px;border-radius:999px;background:rgba(255,255,255,0.12);border:1px solid ${p.accent};font-size:15px;font-weight:700;letter-spacing:0.12em;color:${p.accent};">NEXUS AUCTION HOUSE</div>
      <h1 style="margin-top:22px;font-size:40px;line-height:1.22;font-weight:800;">${escapeHtml(spec.title)}</h1>
      <p style="margin-top:18px;font-size:20px;line-height:1.5;color:rgba(255,255,255,0.82);">${escapeHtml(spec.description)}</p>
    </div>
    <svg width="560" height="500" viewBox="0 0 700 500" style="margin-left:auto;">
      <defs><linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${p.accent}"/><stop offset="100%" stop-color="${p.soft}"/></linearGradient></defs>
      <circle cx="350" cy="245" r="215" fill="rgba(255,255,255,0.06)" stroke="${p.accent}" stroke-width="2"/>
      ${svg}
    </svg>
  </div>`;
  return wrapHtmlDocument(1200, 675, body);
}

export function renderCertificateHtml(spec) {
  const p = getPalette(spec.palette);
  const body = `<div style="width:900px;height:1200px;background:#fcfaf3;padding:42px;color:#1e293b;position:relative;">
    <div style="width:100%;height:100%;border:6px double #b45309;padding:44px;display:flex;flex-direction:column;justify-content:space-between;background:radial-gradient(circle at 50% 45%,#ffffff,#f8f4e6);">
      <div style="text-align:center;border-bottom:2px solid #d97706;padding-bottom:24px;">
        <div style="font-size:16px;font-weight:700;letter-spacing:0.22em;color:#92400e;">${escapeHtml(spec.appraisalAgency).toUpperCase()}</div>
        <h1 style="margin-top:14px;font-size:34px;font-weight:800;color:#0f172a;">CHỨNG THƯ THẨM ĐỊNH HIỆN VẬT</h1>
        <div style="margin-top:10px;font-size:18px;font-weight:700;color:#b45309;">MÃ HỒ SƠ ${escapeHtml(spec.certificateCode)}</div>
      </div>
      <div style="padding:28px;border:1px solid #e2e8f0;border-radius:16px;background:#ffffff;">
        <div style="font-size:14px;font-weight:700;letter-spacing:0.14em;color:#64748b;">TÊN LÔ ĐẤU GIÁ</div>
        <div style="margin-top:8px;font-size:26px;font-weight:800;color:#0f172a;line-height:1.35;">${escapeHtml(spec.title)}</div>
        <div style="margin-top:14px;font-size:18px;line-height:1.55;color:#334155;">${escapeHtml(spec.subtitle)}</div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <div style="font-size:14px;font-weight:700;color:#64748b;">TRẠNG THÁI KIỂM ĐỊNH</div>
          <div style="margin-top:6px;font-size:22px;font-weight:800;color:#047857;">ĐẠT CHUẨN LƯU HÀNH</div>
          <div style="margin-top:10px;font-size:15px;color:#475569;">Hồ sơ lưu trữ điện tử và niêm phong mã định danh.</div>
        </div>
        <svg width="200" height="200" viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="84" fill="${p.accent}" opacity="0.22" stroke="#b45309" stroke-width="5"/>
          <circle cx="100" cy="100" r="64" fill="none" stroke="#b45309" stroke-width="2" stroke-dasharray="5 5"/>
          <text x="100" y="96" text-anchor="middle" font-size="22" font-weight="800" fill="#92400e">VERIFIED</text>
          <text x="100" y="124" text-anchor="middle" font-size="15" font-weight="700" fill="#78350f">${escapeHtml(spec.certificateCode)}</text>
        </svg>
      </div>
    </div>
  </div>`;
  return wrapHtmlDocument(900, 1200, body);
}

export function renderBannerHtml(spec) {
  const p = getPalette(spec.palette);
  const shift = seedShift(spec.bannerKey);
  const svg = getKindSvg(spec.visualKind, p, shift);
  const body = `<div style="width:1600px;height:600px;background:linear-gradient(120deg,${p.dark},${p.bg1} 45%,${p.bg2});display:flex;align-items:center;padding:56px 86px;color:${p.light};position:relative;">
    <div style="width:58%;z-index:2;">
      <div style="display:inline-block;padding:10px 20px;border-radius:999px;background:rgba(255,255,255,0.12);border:1px solid ${p.accent};font-size:16px;font-weight:800;letter-spacing:0.14em;color:${p.accent};">${escapeHtml(spec.badge)}</div>
      <h1 style="margin-top:22px;font-size:48px;line-height:1.18;font-weight:800;">${escapeHtml(spec.title)}</h1>
      <p style="margin-top:18px;font-size:22px;line-height:1.45;color:rgba(255,255,255,0.85);">${escapeHtml(spec.subtitle)}</p>
    </div>
    <svg width="560" height="480" viewBox="0 0 700 500" style="margin-left:auto;">
      <defs><linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${p.accent}"/><stop offset="100%" stop-color="${p.soft}"/></linearGradient></defs>
      <circle cx="350" cy="245" r="220" fill="rgba(255,255,255,0.06)"/>
      ${svg}
    </svg>
  </div>`;
  return wrapHtmlDocument(1600, 600, body);
}

export function renderReviewOrComplaintHtml(spec, width, height, isComplaint) {
  const p = getPalette(spec.palette);
  const shift = seedShift(spec.key);
  const svg = getKindSvg(spec.visualKind, p, shift);
  const badge = isComplaint ? spec.markerLabel : spec.caption;
  const marker = isComplaint
    ? `<circle cx="520" cy="280" r="88" fill="none" stroke="#ef4444" stroke-width="5" stroke-dasharray="10 6"/>`
    : `<rect x="75" y="55" width="${width - 150}" height="${height - 150}" rx="22" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.12)" stroke-width="2"/>`;

  const body = `<div style="width:${width}px;height:${height}px;background:radial-gradient(circle at 50% 42%,${p.bg2},${p.bg1} 70%,${p.dark});position:relative;">
    <svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
      <defs><linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${p.accent}"/><stop offset="100%" stop-color="${p.soft}"/></linearGradient></defs>
      <g transform="translate(${width / 2},${height / 2 - 20}) scale(0.92) translate(-350,-245)">${svg}</g>
      ${marker}
    </svg>
    <div style="position:absolute;left:28px;bottom:24px;padding:10px 18px;border-radius:12px;background:rgba(15,23,42,0.72);color:${p.light};font-size:17px;font-weight:700;border:1px solid ${isComplaint ? '#ef4444' : p.accent};">
      ${escapeHtml(badge)}
    </div>
  </div>`;
  return wrapHtmlDocument(width, height, body);
}
