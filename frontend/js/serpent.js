// Disposition « en serpent » de la chaîne : quand une rangée est pleine, la chaîne tourne
// à 90° et repart dans l'autre sens, au lieu de passer à la ligne (ce qui la couperait).
// Fonction pure, sans DOM : on travaille en unités où une tuile couchée fait 2 x 1.
//
// Le 1er domino est au centre. Le bras droit part vers la droite puis tourne vers le BAS ;
// le bras gauche part vers la gauche puis tourne vers le HAUT : les deux bras ne se gênent jamais.

/**
 * Place un bras de la chaîne.
 * @param {number[]} indices  indices dans la chaîne, du plus proche du centre au plus éloigné
 * @param {number} iProche    0 si la valeur [0] de la tuile est côté centre (bras droit), 1 sinon
 * @param {number} dx         sens de la rangée : +1 vers la droite, -1 vers la gauche
 * @param {number} dy         sens des virages : +1 vers le bas, -1 vers le haut
 */
function bras(chaine, indices, iProche, dx, dy, curseur, limite, items) {
    let y = 0; // haut de la rangée courante
    let dansRangee = 0; // tuiles déjà posées dans cette rangée
    let dernierDouble = false;
    for (const i of indices) {
        const t = chaine[i];
        const proche = t[iProche];
        const loin = t[1 - iProche];
        const double = t[0] === t[1];
        const w = double ? 1 : 2; // largeur occupée dans le sens de la rangée
        const tient = dx > 0 ? curseur + w <= limite.max : curseur - w >= limite.min;
        if (tient || dansRangee === 0) {
            const x = dx > 0 ? curseur : curseur - w;
            if (double) items.push({ i, a: t[0], b: t[1], vertical: true, x, y: y - 0.5, w: 1, h: 2 });
            else if (dx > 0) items.push({ i, a: proche, b: loin, vertical: false, x, y, w: 2, h: 1 });
            else items.push({ i, a: loin, b: proche, vertical: false, x, y, w: 2, h: 1 });
            curseur += dx * w;
            dansRangee++;
            dernierDouble = double;
        } else {
            // plus de place : cette tuile fait le virage, posée debout sous (ou sur) la dernière tuile
            const haut = dy > 0 ? y + (dernierDouble ? 1.5 : 1) : y - (dernierDouble ? 2.5 : 2);
            const x = dx > 0 ? curseur - 1 : curseur;
            // vers le bas la valeur proche est en haut ; vers le haut elle est en bas
            if (dy > 0) items.push({ i, a: proche, b: loin, vertical: true, x, y: haut, w: 1, h: 2 });
            else items.push({ i, a: loin, b: proche, vertical: true, x, y: haut, w: 1, h: 2 });
            y = dy > 0 ? haut + 1 : haut; // la rangée suivante s'accroche au bout de la tuile debout
            curseur = dx > 0 ? curseur - 1 : curseur + 1;
            dx = -dx;
            dansRangee = 0;
            dernierDouble = false;
        }
    }
}

/**
 * @param {number[][]} chaine  tuiles orientées de gauche à droite (S.chaine)
 * @param {number} centre      indice de la 1re tuile posée (S.centre)
 * @param {number} cols        nombre d'unités de largeur disponibles
 * @returns {{items: object[], largeur: number, hauteur: number}} positions en unités, à partir de (0, 0)
 */
export function disposer(chaine, centre, cols) {
    if (!chaine.length) return { items: [], largeur: 0, hauteur: 0 };
    cols = Math.max(6, cols);
    const limite = { min: -cols / 2, max: cols / 2 };
    const items = [];
    const c = chaine[centre];
    const double = c[0] === c[1];
    if (double) items.push({ i: centre, a: c[0], b: c[1], vertical: true, x: -0.5, y: -0.5, w: 1, h: 2 });
    else items.push({ i: centre, a: c[0], b: c[1], vertical: false, x: -1, y: 0, w: 2, h: 1 });
    const demi = double ? 0.5 : 1;
    const droite = [];
    for (let i = centre + 1; i < chaine.length; i++) droite.push(i);
    const gauche = [];
    for (let i = centre - 1; i >= 0; i--) gauche.push(i);
    bras(chaine, droite, 0, +1, +1, demi, limite, items);
    bras(chaine, gauche, 1, -1, -1, -demi, limite, items);

    const x0 = Math.min(...items.map((t) => t.x));
    const y0 = Math.min(...items.map((t) => t.y));
    for (const t of items) {
        t.x -= x0;
        t.y -= y0;
    }
    return {
        items,
        largeur: Math.max(...items.map((t) => t.x + t.w)),
        hauteur: Math.max(...items.map((t) => t.y + t.h)),
    };
}