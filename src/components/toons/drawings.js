// Small cartoons drawn in code: one baby, one mother and one partner, with poses and props. Motion stops when the device asks for less motion.
const SK = '#e9b48f',
  SK2 = '#d99a72',
  INK = '#4a2b3a',
  HAIR = '#4b2e2a';
const eye = (x, y, o) =>
  o === 'shut'
    ? `<path d="M${x - 5} ${y}q5 5 10 0"/>`
    : o === 'happy'
      ? `<path d="M${x - 5} ${y + 2}q5 -7 10 0"/>`
      : o === 'wide'
        ? `<circle cx="${x}" cy="${y}" r="6.5" fill="#fff"/><circle cx="${x}" cy="${y}" r="3.6" fill="${INK}" stroke="none"/>`
        : `<g class="t-blink"><circle cx="${x}" cy="${y}" r="4" fill="${INK}" stroke="none"/><circle cx="${x + 1.3}" cy="${y - 1.4}" r="1.2" fill="#fff" stroke="none"/></g>`;
const mouth = (x, y, m) =>
  m === 'o'
    ? `<ellipse cx="${x}" cy="${y + 2}" rx="4" ry="5" fill="#a8415b" stroke="none"/>`
    : m === 'grin'
      ? `<path d="M${x - 9} ${y - 1}q9 13 18 0z" fill="#a8415b"/>`
      : m === 'flat'
        ? `<path d="M${x - 6} ${y + 2}h12"/>`
        : m === 'wavy'
          ? `<path d="M${x - 9} ${y + 2}q3 -5 6 0t6 0t6 0"/>`
          : `<path d="M${x - 7} ${y}q7 7 14 0"/>`;
const face = (x, y, e, m, d = 14) =>
  `<g fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">${eye(x - d, y, e)}${eye(x + d, y, e)}${mouth(x, y + 12, m)}</g><g fill="#e5707f" opacity=".45"><circle cx="${x - d - 8}" cy="${y + 10}" r="5"/><circle cx="${x + d + 8}" cy="${y + 10}" r="5"/></g>`;
const limb = (d, c = '', w = 15) =>
  `<path class="${c}" d="${d}" stroke="${SK}" stroke-width="${w}" stroke-linecap="round" fill="none"/>`;
const womb = (x = '') =>
  `<circle cx="120" cy="100" r="92" fill="#f3a9b8"/><circle cx="120" cy="100" r="80" fill="#fbd5d3"/><g fill="#fff" opacity=".6"><circle class="t-up" cx="66" cy="120" r="5"/><circle class="t-up b" cx="178" cy="132" r="4"/><circle class="t-up c" cx="82" cy="70" r="3"/></g>${x}`;
const zzz = (x, y) =>
  `<g fill="${INK}" font-family="Georgia,serif" font-weight="700"><text class="t-z" x="${x}" y="${y}" font-size="17">z</text><text class="t-z b" x="${x + 13}" y="${y - 13}" font-size="22">z</text><text class="t-z c" x="${x + 29}" y="${y - 28}" font-size="27">z</text></g>`;
const heart = (x, y, s = 1, c = '#d43f5e') =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path class="t-beat" d="M0 7C-16 -5 -9 -17 0 -8C9 -17 16 -5 0 7z" fill="${c}"/></g>`;
const note = (x, y, c = '') =>
  `<g class="t-note ${c}" fill="${INK}"><ellipse cx="${x}" cy="${y}" rx="5" ry="4"/><path d="M${x + 3} ${y}v-18l9 3v5l-7 -2v12z"/></g>`;
// pose: a = arms, l = legs, e = eyes, m = mouth, x = extras drawn on top
const POSE = {
  float: {},
  wave: { ar: 'M146 128Q172 118 176 92', arc: 't-wave', m: 'grin' },
  kick: {
    lr: 'M134 160Q160 162 182 146',
    lrc: 't-kick',
    m: 'grin',
    e: 'happy',
    x: `<g stroke="#d43f5e" stroke-width="4" stroke-linecap="round"><path d="M190 128l8 -8M196 142h11M192 156l9 6"/></g>`,
  },
  sleep: { e: 'shut', al: 'M98 130Q92 112 100 100', x: zzz(168, 72) },
  hic: {
    e: 'wide',
    m: 'o',
    c: 't-hop',
    x: `<text x="164" y="52" font-family="Georgia,serif" font-weight="700" font-size="21" fill="#b23a55" transform="rotate(10 164 52)">hic!</text>`,
  },
  listen: {
    e: 'happy',
    x: `<path d="M80 80Q80 34 120 34T160 80" fill="none" stroke="#4a2347" stroke-width="6"/><rect x="72" y="70" width="14" height="26" rx="7" fill="#4a2347"/><rect x="154" y="70" width="14" height="26" rx="7" fill="#4a2347"/>${note(40, 84)}${note(186, 66, 'b')}`,
  },
  thumb: { e: 'shut', m: '', ar: 'M146 130Q162 112 130 100', top: 1 },
  stretch: {
    al: 'M94 126Q70 100 64 72',
    ar: 'M146 126Q170 100 176 72',
    ll: 'M106 160Q90 174 78 180',
    lr: 'M134 160Q150 174 162 180',
    m: 'o',
    e: 'shut',
  },
  look: { e: 'wide', m: 'grin' },
  down: { flip: 1, e: 'happy' },
  squish: { al: 'M96 132Q82 142 96 152', ar: 'M144 132Q158 142 144 152', m: 'flat', big: 1 },
  taste: {
    e: 'happy',
    m: '',
    x: `<path d="M113 95q7 6 14 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/><path d="M118 98q0 11 6 11t5 -12z" fill="#e5707f"/>`,
  },
  flex: { al: 'M96 130Q64 138 68 104', ar: 'M144 130Q176 138 172 104', m: 'grin' },
  party: {
    m: 'grin',
    e: 'happy',
    ar: 'M146 128Q172 118 176 92',
    arc: 't-wave',
    x: `<path d="M104 44L120 8L136 44z" fill="#f2b632"/><circle cx="120" cy="8" r="6" fill="#d43f5e"/><path d="M109 33l22 0M113 23h14" stroke="#4a2347" stroke-width="3"/>`,
  },
  pack: {
    e: 'happy',
    m: 'grin',
    x: `<g transform="translate(160 124)"><path d="M12 0v-8h18v8" fill="none" stroke="${INK}" stroke-width="4"/><rect width="42" height="34" rx="6" fill="#4a2347"/><path d="M0 14h42" stroke="#f2b632" stroke-width="4"/></g>`,
  },
};
function baby(n) {
  const p = POSE[n] || {},
    q = `<g class="${p.c || 't-bob'}"><g transform="${p.flip ? 'rotate(180 120 104)' : p.big ? 'translate(-14 -12) scale(1.12)' : ''}"><path d="M120 150Q150 176 196 160" fill="none" stroke="#d98aa0" stroke-width="7"/>
 ${limb(p.ll || 'M108 158Q92 178 108 182')}${limb(p.lr || 'M132 158Q148 178 132 182', p.lrc)}<ellipse cx="120" cy="138" rx="31" ry="30" fill="${SK}"/><path d="M92 144Q120 158 148 144Q146 170 120 170T92 144z" fill="#fff"/>
 ${limb(p.al || 'M96 128Q78 138 84 152')}${p.top ? '' : limb(p.ar || 'M144 128Q162 138 156 152', p.arc)}
 <circle cx="82" cy="82" r="8" fill="${SK2}"/><circle cx="158" cy="82" r="8" fill="${SK2}"/><circle cx="120" cy="76" r="40" fill="${SK}"/><path d="M118 38q-12 -13 2 -16q13 1 8 12" fill="none" stroke="${HAIR}" stroke-width="4" stroke-linecap="round"/>
 ${face(120, 78, p.e, p.m ?? 'smile')}${p.top ? limb(p.ar, p.arc) : ''}${p.x && (n === 'taste' || n === 'listen' || n === 'party') ? p.x : ''}</g></g>`;
  return womb() + q + (p.x && !(n === 'taste' || n === 'listen' || n === 'party') ? p.x : '');
}
const EARLY = {
  egg: `<circle cx="120" cy="100" r="92" fill="#fbd5d3"/><g class="t-bob"><circle cx="120" cy="100" r="50" fill="#fff" opacity=".7"/><circle cx="120" cy="100" r="40" fill="#f7c873"/>${face(120, 96, '', 'smile')}<path d="M92 88h22v9q-11 8 -22 0zM126 88h22v9q-11 8 -22 0zM114 90h12" fill="${INK}" stroke="${INK}" stroke-width="3"/></g>`,
  meet: `<circle cx="120" cy="100" r="92" fill="#fbd5d3"/><g class="t-bob"><circle cx="138" cy="102" r="44" fill="#f7c873"/>${face(138, 98, 'happy', 'grin')}</g><g class="t-swim"><path d="M44 100q-10 -9 -18 0t-18 0" fill="none" stroke="#7a5ba8" stroke-width="5" stroke-linecap="round"/><ellipse cx="60" cy="100" rx="17" ry="12" fill="#7a5ba8"/><circle cx="66" cy="97" r="3" fill="#fff"/></g>${heart(98, 48, 1)}`,
  seed: womb(
    `<path d="M52 150Q120 126 188 150Q170 184 120 184T52 150z" fill="#dd8398"/><g class="t-bob"><ellipse cx="120" cy="128" rx="24" ry="21" fill="${SK}"/>${face(120, 124, 'happy', 'smile', 9)}</g><path d="M84 116L120 88L156 116" fill="none" stroke="#4a2347" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>`,
  ),
  bean: womb(
    `<g class="t-bob"><path d="M126 50C170 50 176 104 150 128C132 146 104 150 92 164C84 172 78 162 84 152C94 134 112 130 110 112C84 104 84 50 126 50z" fill="${SK}"/>${face(126, 82, '', 'smile', 11)}<g fill="${SK2}"><circle cx="152" cy="118" r="7"/><circle cx="124" cy="140" r="6"/></g></g>${heart(134, 118, 1.1)}`,
  ),
};
// bump: 0 for before pregnancy and after birth, up to 1 for the last months.
function person(o, bump = 1) {
  const c = o.c || '#7a4a86',
    s = '#cf8f68',
    dad = o.dad;
  return `<rect x="8" y="14" width="224" height="172" rx="24" fill="${o.bg || '#e9f1ec'}"/><g class="${o.k || 't-sway'}">
 ${dad ? '' : `<circle cx="100" cy="24" r="14" fill="${HAIR}"/><path d="M68 66Q62 28 100 28T132 66L134 92Q100 104 66 92z" fill="${HAIR}"/>`}
 <path d="M66 186Q62 112 100 110T138 186z" fill="${c}"/>${dad || !bump ? '' : `<g transform="translate(${100 - 100 * bump} ${158 - 158 * bump}) scale(${bump})"><ellipse cx="114" cy="158" rx="33" ry="29" fill="${c}"/><ellipse cx="124" cy="150" rx="12" ry="8" fill="#fff" opacity=".18"/></g>`}<rect x="91" y="92" width="18" height="24" rx="8" fill="#ba7a55"/>
 <circle cx="100" cy="68" r="31" fill="${s}"/>${dad ? `<path d="M68 64Q66 32 100 32T132 64Q118 48 100 50T68 64z" fill="${HAIR}"/><path d="M76 82Q100 116 124 82Q118 102 100 102T76 82z" fill="${HAIR}"/>` : `<path d="M69 64Q72 38 104 38Q128 42 131 64Q112 60 104 48Q92 62 69 64z" fill="${HAIR}"/>`}
 ${face(100, 72, o.e, o.m || 'smile', 11)}<path d="${o.arm || 'M74 128Q58 156 92 164'}" stroke="${s}" stroke-width="13" stroke-linecap="round" fill="none"/>${o.arm2 ? `<path class="${o.a2c || ''}" d="${o.arm2}" stroke="${s}" stroke-width="13" stroke-linecap="round" fill="none"/>` : ''}</g>${o.x || ''}`;
}
const PROP = {
  plate: `<ellipse cx="190" cy="140" rx="32" ry="12" fill="#fff"/><g class="t-hop"><circle cx="180" cy="126" r="12" fill="#d9534a"/><path d="M180 114q2 -8 9 -8" stroke="#3f7d4e" stroke-width="4" fill="none"/><path d="M190 132q2 -26 18 -26q4 18 -18 26z" fill="#5b9e58"/></g>`,
  pickle: `<g class="t-wave"><path d="M176 64q14 -14 22 2l12 52q-14 14 -26 2z" fill="#5b9e58"/><g fill="#3f7d4e"><circle cx="190" cy="78" r="3"/><circle cx="194" cy="98" r="3"/></g></g><path d="M166 136h48l-10 38h-28z" fill="#fff"/><circle cx="180" cy="132" r="14" fill="#f3a9b8"/><circle cx="200" cy="132" r="14" fill="#8a5a44"/>`,
  clip: `<g transform="translate(160 78)"><rect width="52" height="70" rx="6" fill="#8a5a44"/><rect x="6" y="9" width="40" height="55" fill="#fff"/><rect x="16" y="-5" width="20" height="11" rx="4" fill="#4a2347"/><path d="M12 24l4 4 7 -8M12 40l4 4 7 -8M28 25h13M28 41h13M12 56h29" stroke="#1c6b52" stroke-width="3" fill="none"/></g>`,
  bag: `<g transform="translate(158 108)"><path d="M14 0v-14h30v14" fill="none" stroke="${INK}" stroke-width="5"/><rect width="60" height="54" rx="9" fill="#d43f5e"/><path d="M0 20h60" stroke="#fff" stroke-width="5"/></g>`,
  drop: `<g class="t-hop"><path d="M190 74q24 32 0 46q-24 -14 0 -46z" fill="#5aa9d6"/></g><path d="M170 150h40l-5 26h-30z" fill="#fff"/><path d="M173 158h34l-3 16h-28z" fill="#5aa9d6"/>`,
  weight: `<g class="t-hop"><path d="M160 92h56" stroke="${INK}" stroke-width="7"/><rect x="152" y="72" width="14" height="40" rx="5" fill="#4a2347"/><rect x="210" y="72" width="14" height="40" rx="5" fill="#4a2347"/></g>`,
  plane: `<g class="t-swim"><path d="M160 78l54 -16q12 0 8 9l-26 11 -18 30 -9 2 8 -27 -17 5z" fill="#4a2347"/></g><path d="M152 132q12 -14 24 0q14 -8 20 8h-46z" fill="#fff"/>`,
  brush: `<g class="t-wave"><rect x="170" y="98" width="52" height="9" rx="4" fill="#d43f5e"/><rect x="164" y="84" width="22" height="15" rx="3" fill="#fff"/></g>`,
  milk: `<rect x="176" y="92" width="32" height="62" rx="9" fill="#fff"/><path d="M176 118h32v27q0 9 -9 9h-14q-9 0 -9 -9z" fill="#fbe9c8"/><rect x="180" y="78" width="24" height="15" rx="4" fill="#f2b632"/><path d="M188 78q4 -13 8 0z" fill="#d99a72"/>`,
  pill: `<g class="t-hop"><rect x="162" y="86" width="56" height="24" rx="12" fill="#fff" transform="rotate(-24 190 98)"/><path d="M190 86h16a12 12 0 0 1 0 24h-16z" fill="#d43f5e" transform="rotate(-24 190 98)"/></g>`,
  cal: `<g transform="translate(158 80)"><rect width="58" height="56" rx="7" fill="#fff"/><path d="M0 7q0 -7 7 -7h44q7 0 7 7v9h-58z" fill="#d43f5e"/><path d="M13 30h32M13 43h20" stroke="${INK}" stroke-width="3" opacity=".4"/></g>${heart(204, 128, 0.8)}`,
  pads: `<g class="t-hop"><path d="M160 116q30 -40 60 0z" fill="#7a5ba8"/><path d="M190 116v32q0 9 9 9" fill="none" stroke="${INK}" stroke-width="4"/></g>`,
  love: heart(188, 92, 2.2),
};
const SCENE = {
  mom: { x: PROP.love },
  sleepy: { e: 'shut', m: 'flat', bg: '#dfe3f4', x: zzz(150, 78) },
  queasy: { e: 'flat', m: 'wavy', bg: '#e6efd9', x: PROP.drop },
  hungry: { e: 'happy', m: 'grin', bg: '#fdeccc', x: PROP.pickle },
  eat: { e: 'happy', bg: '#fdeccc', x: PROP.plate },
  doctor: { x: PROP.clip, bg: '#dcecf3' },
  active: { e: 'happy', m: 'grin', x: PROP.weight, c: '#1c6b52' },
  travel: { x: PROP.plane, bg: '#dcecf3' },
  packing: { e: 'wide', m: 'grin', x: PROP.bag, bg: '#fdeccc' },
  teeth: { m: 'grin', x: PROP.brush, bg: '#dcecf3' },
  milk: { e: 'happy', x: PROP.milk, bg: '#fdeccc' },
  pill: { e: 'wide', m: 'flat', x: PROP.pill },
  plan: { x: PROP.cal },
  drink: { e: 'happy', x: PROP.drop, bg: '#dcecf3' },
  ache: {
    e: 'shut',
    m: 'wavy',
    bg: '#f6e3dc',
    x: `<g stroke="#d43f5e" stroke-width="5" stroke-linecap="round" class="t-beat2"><path d="M166 120l14 -9M168 138h17M164 156l14 9"/></g>`,
  },
  rain: { x: PROP.pads },
  dad: { dad: 1, c: '#2f6f8f', bg: '#e2ecf5', e: 'happy', x: PROP.love },
  dadbag: { dad: 1, c: '#2f6f8f', bg: '#e2ecf5', e: 'wide', m: 'grin', x: PROP.bag },
  dadcook: { dad: 1, c: '#2f6f8f', bg: '#fdeccc', m: 'grin', x: PROP.plate },
  dadplan: { dad: 1, c: '#2f6f8f', bg: '#e2ecf5', x: PROP.clip },
};
// Returns the shapes for one drawing, as SVG text.
export function drawing(name, bump = 1) {
  return EARLY[name] || (SCENE[name] ? person(SCENE[name], bump) : baby(name));
}
