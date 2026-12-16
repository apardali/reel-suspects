"use strict";
/* Original cartoon mugshots. Each face is made up at random from the character's id,
   so the same character always gets the same face, but the face is not meant to look
   like the character or the actor. The game is played from the names and clues. */
const Faces = (() => {
  const hash = s => { let h = 2166136261; for (const c of s) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) } return h >>> 0 };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 };
  const SKIN = ["#fde0c5", "#f6cfa6", "#eab98c", "#d9a066", "#c08552", "#9a6338", "#7a4a29", "#5a341c"];
  const HAIR = ["#1c1a1a", "#2f2018", "#4a2f1e", "#6b4228", "#8c5a2b", "#b5743a", "#d9b064", "#efd8a0", "#9a9a9a", "#e9e4dc", "#a8322a", "#3a2a4a"];
  const SHIRT = ["#2f5d8a", "#8a2f3b", "#3d7a4f", "#6b4f8a", "#b0743a", "#2c2f38", "#c9a227", "#4f7f86", "#7d3c62", "#5a6b2f"];
  const BG = ["#c9ccd3", "#cfd4cc", "#d4cfc6", "#c6cdd6", "#d3cbd3"];

  function svg(id) {
    const r = rng(hash(id)), pick = a => a[Math.floor(r() * a.length)], p = x => r() < x;
    const skin = pick(SKIN), hair = pick(HAIR), shirt = pick(SHIRT), bg = pick(BG);
    const rx = 17 + r() * 5, ry = 21 + r() * 4, cx = 50, cy = 47;
    const top = cy - ry, style = Math.floor(r() * 8);
    const eyeY = cy - 2 + r() * 3, eyeDX = 7 + r() * 2.5, eyeR = 1.9 + r() * .9;
    const darkSkin = SKIN.indexOf(skin) > 4;
    const line = darkSkin ? "#2a1a10" : "#3a2a20";
    let back = "", front = "", extra = "";

    // lineup wall: height lines and numbers
    let wall = `<rect width="100" height="100" fill="${bg}"/>`;
    for (let y = 8; y < 100; y += 8) wall += `<line x1="0" x2="100" y1="${y}" y2="${y}" stroke="#7d8290" stroke-width="${y % 16 ? .35 : .8}" opacity=".7"/>`;
    for (let y = 16, h = 7; y < 90; y += 16, h--) wall += `<text x="3" y="${y - 1.5}" font-size="4.2" font-family="monospace" fill="#5b606c">${h}'</text>`;

    // hair behind the head
    if (style == 2) back = `<path d="M${cx - rx - 4} ${cy} Q${cx - rx - 6} ${top - 6} ${cx} ${top - 7} Q${cx + rx + 6} ${top - 6} ${cx + rx + 4} ${cy} L${cx + rx + 6} ${cy + ry + 14} L${cx - rx - 6} ${cy + ry + 14} Z" fill="${hair}"/>`;
    if (style == 3) back = `<circle cx="${cx}" cy="${cy - 6}" r="${rx + 9}" fill="${hair}"/>` + Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (1 + i / 8); return `<circle cx="${cx + Math.cos(a) * (rx + 8)}" cy="${cy - 6 + Math.sin(a) * (rx + 8)}" r="5" fill="${hair}"/>` }).join("");
    if (style == 6) back = `<path d="M${cx - rx - 4} ${cy + 8} Q${cx - rx - 6} ${top - 6} ${cx} ${top - 6} Q${cx + rx + 6} ${top - 6} ${cx + rx + 4} ${cy + 8} Q${cx + rx + 3} ${cy + 14} ${cx + rx - 2} ${cy + 12} L${cx - rx + 2} ${cy + 12} Q${cx - rx - 3} ${cy + 14} ${cx - rx - 4} ${cy + 8} Z" fill="${hair}"/>`;

    // shoulders, neck, ears, head
    const body = `<path d="M10 100 Q14 ${cy + ry + 8} ${cx} ${cy + ry + 6} Q86 ${cy + ry + 8} 90 100 Z" fill="${shirt}"/>` +
      (p(.5) ? `<path d="M${cx - 8} ${cy + ry + 5} L${cx} ${cy + ry + 14} L${cx + 8} ${cy + ry + 5}" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="2"/>` : "") +
      `<rect x="${cx - 6}" y="${cy + ry - 6}" width="12" height="12" rx="4" fill="${skin}"/>` +
      `<ellipse cx="${cx - rx}" cy="${eyeY + 3}" rx="3.2" ry="4.5" fill="${skin}"/><ellipse cx="${cx + rx}" cy="${eyeY + 3}" rx="3.2" ry="4.5" fill="${skin}"/>` +
      `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${skin}"/>`;

    // hair on top
    const cap = (d = 0) => `<path d="M${cx - rx - 1} ${cy - 2 + d} Q${cx - rx - 2} ${top - 5} ${cx} ${top - 5} Q${cx + rx + 2} ${top - 5} ${cx + rx + 1} ${cy - 2 + d} Q${cx + rx - 3} ${top + 6} ${cx + 4} ${top + 7} Q${cx - rx + 3} ${top + 6} ${cx - rx - 1} ${cy - 2 + d} Z" fill="${hair}"/>`;
    if (style == 1 || style == 2 || style == 6) front = cap(style == 1 ? -6 : 0);
    if (style == 3) front = `<path d="M${cx - rx} ${cy - 6} Q${cx} ${top - 2} ${cx + rx} ${cy - 6} Q${cx} ${top + 8} ${cx - rx} ${cy - 6} Z" fill="${hair}"/>`;
    if (style == 4) front = cap(-4) + `<circle cx="${cx}" cy="${top - 8}" r="8" fill="${hair}"/>`;
    if (style == 5) front = cap(-6) + `<path d="M${cx - 10} ${top - 2} Q${cx + 4} ${top - 16} ${cx + 16} ${top - 2} Z" fill="${hair}"/>`;
    if (style == 7) front = Array.from({ length: 7 }, (_, i) => `<path d="M${cx - rx + 2 + i * (rx * 2 - 4) / 6} ${top + 4} l-3 -9 l6 2 Z" fill="${hair}"/>`).join("") + cap(-8);

    // eyes, brows, nose, mouth
    const browT = (r() - .5) * 4, browW = 1.4 + r() * 1.4;
    let face = `<g fill="#1e1712"><circle cx="${cx - eyeDX}" cy="${eyeY}" r="${eyeR}"/><circle cx="${cx + eyeDX}" cy="${eyeY}" r="${eyeR}"/></g>` +
      `<g fill="#fff"><circle cx="${cx - eyeDX + .6}" cy="${eyeY - .7}" r=".6"/><circle cx="${cx + eyeDX + .6}" cy="${eyeY - .7}" r=".6"/></g>` +
      `<g stroke="${style == 0 ? line : hair}" stroke-width="${browW}" stroke-linecap="round"><line x1="${cx - eyeDX - 3.5}" y1="${eyeY - 5 - browT}" x2="${cx - eyeDX + 3}" y2="${eyeY - 5 + browT}"/><line x1="${cx + eyeDX - 3}" y1="${eyeY - 5 + browT}" x2="${cx + eyeDX + 3.5}" y2="${eyeY - 5 - browT}"/></g>` +
      `<path d="M${cx} ${eyeY + 2} q-2.5 6 0 7" fill="none" stroke="${line}" stroke-opacity=".45" stroke-width="1.3" stroke-linecap="round"/>`;
    const mY = eyeY + 13 + r() * 2, m = Math.floor(r() * 5);
    face += m == 0 ? `<path d="M${cx - 6} ${mY} Q${cx} ${mY + 5} ${cx + 6} ${mY}" fill="none" stroke="${line}" stroke-width="1.6" stroke-linecap="round"/>`
      : m == 1 ? `<path d="M${cx - 6} ${mY} Q${cx} ${mY + 8} ${cx + 6} ${mY} Z" fill="#5a1f22"/><path d="M${cx - 4} ${mY + .6} h8" stroke="#fff" stroke-width="1.4"/>`
      : m == 2 ? `<line x1="${cx - 5}" y1="${mY + 1}" x2="${cx + 5}" y2="${mY + 1}" stroke="${line}" stroke-width="1.6" stroke-linecap="round"/>`
      : m == 3 ? `<path d="M${cx - 5} ${mY + 1} Q${cx + 1} ${mY + 2} ${cx + 6} ${mY - 2}" fill="none" stroke="${line}" stroke-width="1.6" stroke-linecap="round"/>`
      : `<ellipse cx="${cx}" cy="${mY + 1.5}" rx="2.6" ry="3" fill="#5a1f22"/>`;
    if (p(.3)) face += `<circle cx="${cx - eyeDX - 2}" cy="${mY - 2}" r="3" fill="#e06a6a" opacity=".25"/><circle cx="${cx + eyeDX + 2}" cy="${mY - 2}" r="3" fill="#e06a6a" opacity=".25"/>`;
    if (p(.12)) face += Array.from({ length: 6 }, (_, i) => `<circle cx="${cx + (i < 3 ? -1 : 1) * (eyeDX - 2 + (i % 3) * 2)}" cy="${eyeY + 6 + (i % 2)}" r=".6" fill="#8a5a3a" opacity=".6"/>`).join("");

    // extras
    if (p(.22)) extra += `<path d="M${cx - rx + 3} ${cy + 4} Q${cx - rx + 4} ${cy + ry + 4} ${cx} ${cy + ry + 3} Q${cx + rx - 4} ${cy + ry + 4} ${cx + rx - 3} ${cy + 4} Q${cx + 7} ${mY + 7} ${cx} ${mY + 6} Q${cx - 7} ${mY + 7} ${cx - rx + 3} ${cy + 4} Z" fill="${hair}" opacity=".92"/>`;
    else if (p(.15)) extra += `<path d="M${cx - 7} ${mY - 2} Q${cx} ${mY - 6} ${cx + 7} ${mY - 2} Q${cx} ${mY - 3} ${cx - 7} ${mY - 2} Z" fill="${hair}"/>`;
    if (p(.28)) { const g = p(.5) ? "#1e1712" : "#8a2f3b"; extra += `<g fill="none" stroke="${g}" stroke-width="1.3"><rect x="${cx - eyeDX - 5}" y="${eyeY - 4}" width="10" height="8" rx="${p(.5) ? 4 : 1.5}"/><rect x="${cx + eyeDX - 5}" y="${eyeY - 4}" width="10" height="8" rx="${p(.5) ? 4 : 1.5}"/><line x1="${cx - eyeDX + 5}" y1="${eyeY}" x2="${cx + eyeDX - 5}" y2="${eyeY}"/></g>` }
    if (p(.15)) extra += `<circle cx="${cx - rx}" cy="${eyeY + 9}" r="1.4" fill="#e8c34a"/><circle cx="${cx + rx}" cy="${eyeY + 9}" r="1.4" fill="#e8c34a"/>`;
    const hatRoll = r();
    if (hatRoll < .12) { const hc = pick(["#2a2a2e", "#5a4632", "#6b2230"]); extra += `<ellipse cx="${cx}" cy="${top + 3}" rx="${rx + 11}" ry="4" fill="${hc}"/><path d="M${cx - rx + 2} ${top + 3} L${cx - rx + 5} ${top - 12} Q${cx} ${top - 17} ${cx + rx - 5} ${top - 12} L${cx + rx - 2} ${top + 3} Z" fill="${hc}"/><rect x="${cx - rx + 3}" y="${top - 2}" width="${rx * 2 - 6}" height="3" fill="#c9a227" opacity=".8"/>` }
    else if (hatRoll < .2) { const hc = pick(["#c0392b", "#2f5d8a", "#3d7a4f", "#c9a227"]); extra += `<path d="M${cx - rx - 1} ${top + 7} Q${cx - rx} ${top - 10} ${cx} ${top - 10} Q${cx + rx} ${top - 10} ${cx + rx + 1} ${top + 7} Z" fill="${hc}"/><rect x="${cx - rx - 2}" y="${top + 3}" width="${rx * 2 + 4}" height="5" rx="2" fill="${hc}"/><rect x="${cx - rx - 2}" y="${top + 3}" width="${rx * 2 + 4}" height="5" rx="2" fill="#000" opacity=".2"/><circle cx="${cx}" cy="${top - 11}" r="3" fill="#fff" opacity=".85"/>` }

    return `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false">${wall}${back}${body}${front}${face}${extra}</svg>`;
  }
  return { svg };
})();
