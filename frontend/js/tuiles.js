// Dessin des tuiles de domino en SVG

const PIP = { 0: [], 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };

const pips = (n, x, y) =>
    PIP[n]
        .map((i) => {
            const cx = x + 26 + (i % 3) * 24,
                cy = y + 26 + ((i / 3) | 0) * 24;
            return `<circle cx="${cx}" cy="${cy + 1.6}" r="9" fill="#fff" opacity=".8"/><circle cx="${cx}" cy="${cy}" r="8.6" fill="url(#pip)"/>`;
        })
        .join("");

/** Face d'une tuile a|b ; v = vrai pour une tuile verticale ; style = CSS en ligne (position). */
export function tuile(a, b, v, style = "") {
    const w = v ? 100 : 200,
        h = v ? 200 : 100,
        pa = pips(a, 0, 0),
        pb = v ? pips(b, 0, 100) : pips(b, 100, 0);
    const sep = v
        ? `<line x1="12" y1="100" x2="88" y2="100" stroke="#0004" stroke-width="3"/><line x1="12" y1="102" x2="88" y2="102" stroke="#fff9" stroke-width="2"/><circle cx="50" cy="100" r="6" fill="url(#laiton)"/>`
        : `<line x1="100" y1="12" x2="100" y2="88" stroke="#0004" stroke-width="3"/><line x1="102" y1="12" x2="102" y2="88" stroke="#fff9" stroke-width="2"/><circle cx="100" cy="50" r="6" fill="url(#laiton)"/>`;
    return `<svg class="tile ${v ? "v" : "h"}" ${style ? ` style="${style}"` : ""} viewBox="0 0 ${w} ${h}" role="img" aria-label="${a}-${b}"><rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="15" fill="url(#ivoire)" stroke="#0003" stroke-width="2"/><rect x="6" y="6" width="${w - 12}" height="${h - 12}" rx="12" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2"/>${pa}${pb}${sep}</svg>`;
}

/** Dos d'une tuile (adversaire et pioche). */
export const dos = (v) =>
    `<svg class="tile" viewBox="0 0 ${v ? 100 : 200} ${v ? 200 : 100}" aria-hidden="true"><rect x="2" y="2" width="${v ? 96 : 196}" height="${v ? 196 : 96}" rx="15" fill="url(#ebene)" stroke="#000a" stroke-width="2"/><rect x="8" y="8" width="${v ? 84 : 184}" height="${v ? 42 : 32}" rx="10" fill="#fff" opacity=".07"/><circle cx="${v ? 50 : 100}" cy="${v ? 100 : 50}" r="7" fill="url(#laiton)"/></svg>`;