/* モンスターの絵（SVG）。体の形が疑問詞の意味を表す：
 * What=なぞの箱 / Who=仮面 / Where=地図ピン / When=目ざまし時計 / Why=ひらめき電球 / How=車輪 /
 * Which=右と左のふたご / Whose=名札つきリュック / How many=目がたくさん / How much=お金ぶくろ /
 * How old=ろうそくのケーキ / How long=ものさしヘビ / How often=カレンダー */
const INK = '#2b1f4b';
const eye = (x, y, r = 7) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${INK}" stroke-width="2.5"/><circle cx="${x + r * .15}" cy="${y + r * .1}" r="${r * .52}" fill="${INK}"/><circle cx="${x - r * .1}" cy="${y - r * .25}" r="${r * .2}" fill="#fff"/>`;
const smile = (x, y, w = 8) => `<path d="M${x - w} ${y}q${w} ${w * 1.3} ${w * 2} 0z" fill="#8c2340" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
const cheeks = (x1, x2, y) => `<ellipse cx="${x1}" cy="${y}" rx="4" ry="2.6" fill="#ff8fa8" opacity=".75"/><ellipse cx="${x2}" cy="${y}" rx="4" ry="2.6" fill="#ff8fa8" opacity=".75"/>`;
const S = `stroke="${INK}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"`;
const feet = (x1, x2, y, c) => `<ellipse cx="${x1}" cy="${y}" rx="8" ry="5" fill="${c}" ${S}/><ellipse cx="${x2}" cy="${y}" rx="8" ry="5" fill="${c}" ${S}/>`;

const BODIES = {
  what: (c, d) => `${feet(38, 62, 88, d)}<rect x="20" y="42" width="60" height="45" rx="7" fill="${c}" ${S}/><path d="M50 42v45" stroke="${d}" stroke-width="9"/><path d="M14 40 L70 22 L76 36 L20 54z" fill="${d}" ${S}/><text x="50" y="21" font-size="24" font-weight="700" text-anchor="middle" fill="#fff" stroke="${INK}" stroke-width="5" paint-order="stroke" font-family="Fredoka,sans-serif">?</text>${eye(38, 62)}${eye(62, 62)}${smile(50, 72)}`,
  who: (c, d) => `${feet(38, 62, 88, d)}<path d="M18 58q-4-32 32-34q36 2 32 34q-2 30-32 30q-30 0-32-30z" fill="${c}" ${S}/><path d="M50 24q-4-14 6-16q4 8-2 16" fill="${d}" ${S}/><path d="M12 48q18-10 38 0q20-10 38 0q2 24-20 24q-12 0-18-10q-6 10-18 10q-22 0-20-24z" fill="${INK}"/>${eye(33, 57, 8)}${eye(67, 57, 8)}${smile(50, 77, 6)}`,
  where: (c, d) => `<ellipse cx="50" cy="92" rx="16" ry="4" fill="${INK}" opacity=".25"/><path d="M50 91Q18 60 18 40a32 32 0 0 1 64 0Q82 60 50 91z" fill="${c}" ${S}/><circle cx="50" cy="40" r="20" fill="#fff" ${S}/><circle cx="53" cy="41" r="10" fill="${INK}"/><circle cx="49" cy="37" r="4" fill="#fff"/>${smile(50, 67, 6)}<path d="M19 48l-11 6M81 48l11-8" ${S} fill="none"/>`,
  when: (c, d) => `<path d="M32 82l-7 9M68 82l7 9" ${S}/><path d="M16 34a14 14 0 0 1 22-15zM84 34a14 14 0 0 0-22-15z" fill="${d}" ${S}/><path d="M50 20v-9M43 10h14" ${S}/><circle cx="50" cy="54" r="34" fill="${c}" ${S}/><circle cx="50" cy="54" r="25" fill="#fff" ${S}/>${eye(41, 48, 6)}${eye(59, 48, 6)}<path d="M50 57v-10M50 57l8 4" stroke="${d}" stroke-width="4" stroke-linecap="round"/>${smile(50, 66, 6)}`,
  why: (c, d) => `<path d="M50 3v6M14 18l6 5M86 18l-6 5M6 48h7M94 48h-7" stroke="#ffc93c" stroke-width="5" stroke-linecap="round"/><path d="M50 14a31 31 0 0 1 20 55q-4 4-4 9H34q0-5-4-9A31 31 0 0 1 50 14z" fill="${c}" ${S}/><path d="M34 78h32v7q0 7-8 7H42q-8 0-8-7z" fill="${d}" ${S}/><path d="M34 85h32" ${S}/>${eye(39, 47, 8)}${eye(61, 47, 8)}<path d="M29 35q7-6 14-2M57 31q8-3 14 4" ${S} fill="none"/><ellipse cx="50" cy="63" rx="4.500" ry="5.500" fill="#8c2340" stroke="${INK}" stroke-width="2.500"/>`,
  how: (c, d) => `<path d="M14 66q-2-14 12-16l6-18q2-8 12-8h14q8 0 11 7l7 19q12 2 11 16z" fill="${c}" ${S}/><path d="M36 48l5-15h18l6 15z" fill="#fff" ${S}/>${eye(44, 42, 6)}${eye(57, 42, 6)}${smile(50, 57, 7)}<circle cx="30" cy="76" r="13" fill="${INK}"/><circle cx="30" cy="76" r="6" fill="${d}"/><circle cx="70" cy="76" r="13" fill="${INK}"/><circle cx="70" cy="76" r="6" fill="${d}"/><path d="M4 58h6M2 68h7" ${S}/>`,
  which: (c, d) => `${feet(36, 64, 88, d)}<path d="M50 88H34Q18 88 20 66Q8 58 10 40Q12 20 30 20Q48 20 50 46z" fill="${c}" ${S}/><path d="M50 88H66Q82 88 80 66Q92 58 90 40Q88 20 70 20Q52 20 50 46z" fill="${d}" ${S}/>${eye(24, 42, 6)}${eye(37, 42, 6)}${eye(63, 42, 6)}${eye(76, 42, 6)}${smile(31, 54, 6)}${smile(69, 54, 6)}<path d="M28 74h-9l5-5M19 74l5 5M72 74h9l-5-5M81 74l-5 5" fill="none" stroke="#fff" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>`,
  whose: (c, d) => `<path d="M36 22q0-13 14-13t14 13" fill="none" ${S}/><rect x="10" y="50" width="16" height="30" rx="7" fill="${d}" ${S}/><rect x="74" y="50" width="16" height="30" rx="7" fill="${d}" ${S}/><path d="M20 46q0-27 30-27t30 27v36q0 8-8 8H28q-8 0-8-8z" fill="${c}" ${S}/>${eye(38, 41)}${eye(62, 41)}${smile(50, 50, 7)}<rect x="30" y="64" width="40" height="19" rx="4" fill="#fff" ${S}/><path d="M36 71h16M36 77h24" stroke="${d}" stroke-width="3" stroke-linecap="round"/><path d="M59 72a3 3 0 1 1 .1 0z" fill="${d}"/>`,
  how_many: (c, d) => `${feet(34, 66, 88, d)}<path d="M20 64Q10 44 26 34Q30 14 50 18Q70 14 74 34Q90 44 80 64Q82 88 50 88Q18 88 20 64z" fill="${c}" ${S}/>${eye(50, 31, 8)}${eye(31, 44, 7)}${eye(69, 44, 7)}${eye(44, 54, 6)}${eye(60, 55, 7)}${smile(50, 71, 9)}<path d="M36 19l-5-11M64 19l5-11" ${S}/><circle cx="31" cy="7" r="4" fill="${d}" ${S}/><circle cx="69" cy="7" r="4" fill="${d}" ${S}/>`,
  how_much: (c, d) => `<path d="M36 26Q26 12 38 12q6 4 12 0q6 4 12 0q12 0 2 14z" fill="${c}" ${S}/><path d="M36 28Q12 50 14 70q2 21 36 21t36-21Q88 50 64 28z" fill="${c}" ${S}/><path d="M33 28h34" stroke="${d}" stroke-width="8" stroke-linecap="round"/>${eye(38, 47)}${eye(62, 47)}${smile(50, 55, 7)}<circle cx="50" cy="76" r="11.500" fill="#ffe27a" ${S}/><path d="M45 70l5 6l5-6M50 76v7M46 78h8" stroke="${INK}" stroke-width="2.600" fill="none" stroke-linecap="round"/>`,
  how_old: (c, d) => `${[30, 50, 70].map((x) => `<rect x="${x - 3.5}" y="20" width="7" height="20" rx="2" fill="#fff" ${S}/><path d="M${x} 5q8 9 0 13q-8-4 0-13z" fill="#ffb020" stroke="${INK}" stroke-width="2.500"/>`).join('')}<path d="M16 48q0-10 10-10h48q10 0 10 10v32q0 9-9 9H25q-9 0-9-9z" fill="${c}" ${S}/><path d="M16 50q0-12 10-12h48q10 0 10 12q-3 9-9 4q-7 9-13 0q-6 8-12 0q-7 8-13 0q-6 8-12 0q-6 5-9-4z" fill="#fff" ${S}/>${eye(39, 67)}${eye(61, 67)}${smile(50, 76, 6)}`,
  how_long: (c, d) => `<path d="M12 84H66Q82 84 82 72T66 60H40Q26 60 26 47T40 34H58" fill="none" stroke="${INK}" stroke-width="22" stroke-linecap="round"/><path d="M12 84H66Q82 84 82 72T66 60H40Q26 60 26 47T40 34H58" fill="none" stroke="${c}" stroke-width="15" stroke-linecap="round"/><path d="M18 84v-6M27 84v-6M36 84v-6M45 84v-6M54 84v-6M63 84v-6M64 60v-6M55 60v-6M46 60v-6" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M84 32h9l4-4M93 32l4 4" fill="none" stroke="#e0244f" stroke-width="3" stroke-linecap="round"/><ellipse cx="66" cy="28" rx="21" ry="18" fill="${c}" ${S}/>${eye(60, 23, 6)}${eye(75, 23, 6)}${smile(68, 34, 6)}`,
  how_often: (c, d) => `${feet(36, 64, 89, d)}<rect x="16" y="20" width="68" height="68" rx="9" fill="#fff" ${S}/><path d="M16 40v-11q0-9 9-9h50q9 0 9 9v11z" fill="${c}" ${S}/><path d="M34 26V11M66 26V11" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>${eye(38, 50)}${eye(62, 50)}${smile(50, 57, 6)}${[30, 50, 70].map((x) => `<path d="M${x - 6} 76l4 5l8-9" fill="none" stroke="${c}" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/>`).join('')}`,
};
/* いろちがい：0=もとの色 1=さくら 2=よぞら 3=きん */
const COLORS = [
  { name: 'もとの色' }, { name: 'さくら', c: '#ffb3cf', d: '#f0749f' }, { name: 'よぞら', c: '#6472d8', d: '#8be0f0' }, { name: 'きん', c: '#ffd447', d: '#f39a1f' },
];
function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  return '#' + [16, 8, 0].map((s) => Math.round(((n >> s) & 255) * k).toString(16).padStart(2, '0')).join('');
}
const CROWN = { what: [-14, 30], who: [0, 24], where: [0, 8], when: [0, 13], why: [0, 14], how: [0, 26], which: [0, 25], whose: [0, 9], how_many: [0, 18], how_much: [0, 10], how_old: [0, 3], how_long: [16, 10], how_often: [0, 18] };
/** lv: 1〜3（2=かんむり、3=つばさ） */
function buddy(w, color = 0, lv = 1) {
  const base = WORDS[w].c;
  const c = color ? COLORS[color].c : base;
  const d = color ? COLORS[color].d : shade(base, .72);
  const wings = lv >= 3 ? `<path d="M20 58Q-8 34-10 60Q-12 74 2 72Q-2 84 20 78z" fill="#fff" ${S}/><path d="M80 58Q108 34 110 60Q112 74 98 72Q102 84 80 78z" fill="#fff" ${S}/>` : '';
  const [cx, cy] = CROWN[w];
  const crown = lv >= 2 ? `<path transform="translate(${cx} ${cy})" d="M36 2l-3-15l10 7l7-11l7 11l10-7l-3 15z" fill="#ffd23f" ${S}/>` : '';
  return `<svg class="mon" viewBox="-14 -20 128 118" aria-hidden="true">${wings}${BODIES[w](c, d)}${crown}</svg>`;
}
/** 敵「モヤモヤ」 kind: normal / gold / heart / king */
function fog(kind = 'normal') {
  const f = { normal: ['#8d7bc4', '#6a589f'], gold: ['#ffd447', '#e09a10'], heart: ['#ff9dbb', '#e0628a'], king: ['#5c4a94', '#3d2f6e'] }[kind];
  const face = kind === 'king'
    ? `<path d="M26 46l18 8M74 46l-18 8" ${S}/>${eye(37, 58, 8)}${eye(63, 58, 8)}<path d="M36 76q14-10 28 0q-14 8-28 0z" fill="#fff" ${S}/><path d="M32 20l-4-18l12 9l10-13l10 13l12-9l-4 18z" fill="#ffd23f" ${S}/>`
    : `${eye(39, 54, 8)}${eye(61, 54, 8)}<path d="M43 72q7-7 14 0" fill="none" ${S}/>${kind === 'heart' ? '<path d="M50 30c-9-10-20 2 0 12c20-10 9-22 0-12z" fill="#e0244f"/>' : ''}`;
  return `<svg class="fog" viewBox="-2 -10 104 108" aria-hidden="true"><path d="M20 88Q2 84 8 66Q-2 48 16 42Q16 20 38 24Q50 8 64 22Q86 20 84 42Q102 50 92 66Q98 84 80 88Q70 98 60 88Q50 98 40 88Q30 98 20 88z" fill="${f[0]}" ${S}/><path d="M20 78q12 7 22 0M60 80q10 6 20-2" stroke="${f[1]}" stroke-width="4" fill="none" stroke-linecap="round"/>${face}</svg>`;
}
