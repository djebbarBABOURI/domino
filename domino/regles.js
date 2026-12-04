/** Règles du domino pour 2 joueurs, avec pioche.
 *
 * Une tuile est un tableau [a, b] avec a <= b. Le plateau est résumé par ses deux
 * bouts [gauche, droite]. 
 * 
 * Actions possibles :
 *   ["J", tuile, cote]  poser une tuile ('G', 'D' ou null pour la 1re tuile)
 *   ["P", i]            piocher la tuile numéro i de la pioche (sans coup possible)
 *   ["X"]               passer (sans coup possible et pioche vide)
 *
 * Un état est un objet qu'on ne modifie jamais : jouer() en renvoie un nouveau.
 * Pour que les copies restent bien, les ensembles sont des masques de bits :
 *   jouees : bit n = la tuile TOUTES[n] est déjà posée
 *   manque : bit v = le joueur a dû piocher ou passer sur la valeur v
 */

export const TOUTES = [];
for (let a = 0; a < 7; a++) for (let b = a; b < 7; b++) TOUTES.push([a, b]);

/** Numéro d'une tuile dans TOUTES (sert aux masques de bits et aux clés). */
const NUMERO = Array.from({ length: 7 }, () => Array(7).fill(-1));
TOUTES.forEach(([a, b], n) => {
    NUMERO[a][b] = n;
});
export const numero = (t) => NUMERO[t[0]][t[1]];

export const points = (t) => t[0] + t[1];

export const egales = (t, u) => t[0] === u[0] && t[1] === u[1];

/** Ordre lexicographique des tuiles */
export const comparerTuiles = (t, u) => t[0] - u[0] || t[1] - u[1];

export const sommePoints = (main) => main.reduce((s, t) => s + points(t), 0);

/** Valeur de la tuile t qui reste libre quand on pose t sur la valeur v. */
export const autreCote = (t, v) => (t[0] === v ? t[1] : t[0]);

/** Côtés où la tuile t peut être posée ('G', 'D', ou null pour la 1re tuile). */
export function cotes(t, bouts) {
    if (bouts === null) return [null];
    const [g, d] = bouts;
    const res = [];
    if (t[0] === g || t[1] === g) res.push("G");
    // si g == d, jouer à droite revient à jouer à gauche
    if ((t[0] === d || t[1] === d) && g !== d) res.push("D");
    return res;
}

/** Nouveaux bouts après la pose de t. */
export function poser(bouts, t, cote) {
    if (bouts === null) return [t[0], t[1]];
    const [g, d] = bouts;
    if (cote === "G") return [autreCote(t, g), d];
    return [g, autreCote(t, d)];
}



/** Le plus gros double ouvre ; à défaut, la tuile la plus lourde. */
export function ouverture(mains) {
    let meilleur = null;
    mains.forEach((main, j) => {
        for (const t of main) {
            const k = [t[0] === t[1] ? 1 : 0, points(t), Math.max(t[0], t[1])];
            if (meilleur === null || plusGrand(k, meilleur.k)) meilleur = { k, j, t };
        }
    });
    return [meilleur.j, meilleur.t];
}

function plusGrand(k, autre) {
    for (let i = 0; i < k.length; i++) {
        if (k[i] !== autre[i]) return k[i] > autre[i];
    }
    return false;
}

/** Distribue une manche : 7 tuiles chacun, 14 dans la pioche. */
export function nouvellePartie(rng) {
    const tuiles = TOUTES.slice();
    rng.shuffle(tuiles);
    const mains = [tuiles.slice(0, 7).sort(comparerTuiles), tuiles.slice(7, 14).sort(comparerTuiles)];
    const [j, t] = ouverture(mains);
    return {
        mains, // [main0, main1], chaque main est un tableau de tuiles triées
        stock: tuiles.slice(14), // la pioche
        bouts: null,
        joueur: j, // joueur dont c'est le tour
        passes: 0, // passes consécutives
        jouees: 0, // masque des tuiles déjà posées
        manque: [0, 0], // manque[p] = masque des valeurs sur lesquelles p a dû piocher ou passer
        chaine: [], // tuiles posées, orientées de gauche à droite (affichage)
        centre: 0, // indice de la 1re tuile posée dans la chaîne
        ouverture: t, // tuile qui doit ouvrir la manche
    };
}


/** Poses possibles du joueur courant : liste de ["J", tuile, côté]. */
export function coups(etat) {
    const main = etat.mains[etat.joueur];
    if (etat.bouts === null && main.some((t) => egales(t, etat.ouverture))) {
        return [["J", etat.ouverture, null]];
    }
    const res = [];
    for (const t of main) for (const c of cotes(t, etat.bouts)) res.push(["J", t, c]);
    return res;
}

/** Coups ; sinon piocher (la 1re tuile, pour la recherche) ; sinon passer. */
export function actions(etat) {
    const c = coups(etat);
    if (c.length) return c;
    return etat.stock.length ? [["P", 0]] : [["X"]];
}

const masqueBouts = (bouts) => (1 << bouts[0]) | (1 << bouts[1]);

export function jouer(etat, action) {
    const j = etat.joueur;
    const manque = etat.manque.slice();
    if (action[0] === "X") {
        manque[j] |= masqueBouts(etat.bouts);
        return { ...etat, joueur: 1 - j, passes: etat.passes + 1, manque };
    }
    const mains = etat.mains.slice();
    if (action[0] === "P") {
        // le joueur garde la main : il pioche jusqu'à pouvoir jouer
        const i = action[1];
        mains[j] = [...mains[j], etat.stock[i]].sort(comparerTuiles);
        manque[j] |= masqueBouts(etat.bouts);
        return { ...etat, mains, stock: [...etat.stock.slice(0, i), ...etat.stock.slice(i + 1)], manque };
    }
    const [, t, cote] = action;
    mains[j] = mains[j].filter((x) => !egales(x, t));
    let { chaine, centre } = etat;
    if (cote === null) {
        chaine = [[t[0], t[1]]];
    } else if (cote === "G") {
        chaine = [[autreCote(t, etat.bouts[0]), etat.bouts[0]], ...chaine];
        centre += 1;
    } else {
        chaine = [...chaine, [etat.bouts[1], autreCote(t, etat.bouts[1])]];
    }
    return {
        mains,
        stock: etat.stock,
        bouts: poser(etat.bouts, t, cote),
        joueur: 1 - j,
        passes: 0,
        jouees: etat.jouees | (1 << numero(t)),
        manque: etat.manque,
        chaine,
        centre,
        ouverture: etat.ouverture,
    };
}

export const estFinal = (etat) => !etat.mains[0].length || !etat.mains[1].length || etat.passes >= 2;

/** 0 ou 1, ou -1 pour une égalité (partie bloquée : le moins de points gagne). */
export function gagnant(etat) {
    if (!etat.mains[0].length) return 0;
    if (!etat.mains[1].length) return 1;
    const a = sommePoints(etat.mains[0]);
    const b = sommePoints(etat.mains[1]);
    return a < b ? 0 : a > b ? 1 : -1;
}

/** [gagnant, points gagnés]. Main vidée : total de l'adversaire ; blocage : l'écart. */
export function pointsManche(etat) {
    const g = gagnant(etat);
    if (g === -1) return [-1, 0];
    const a = sommePoints(etat.mains[0]);
    const b = sommePoints(etat.mains[1]);
    if (etat.mains[g].length) return [g, Math.abs(a - b)];
    return [g, g === 0 ? b : a];
}


/** Détermination : génère une main adverse et une pioche compatibles avec les infos connues.
 *
 * Seule la taille de la main adverse est connue. Les tuiles liées à un passage
 * ou une pioche sont moins probables (tirage pondéré sans remise).
 */
export function mondePossible(etat, moi, rng, penalite = 0.15) {
    const adv = 1 - moi;
    const inconnues = TOUTES.filter(
        (t) => !(etat.jouees & (1 << numero(t))) && !etat.mains[moi].some((u) => egales(t, u)),
    );
    const cle = new Map();
    for (const t of inconnues) {
        const pese = ((1 << t[0]) | (1 << t[1])) & etat.manque[adv];
        cle.set(t, rng.random() ** (1 / (pese ? penalite : 1.0)));
    }
    const ordre = inconnues.slice().sort((x, y) => cle.get(y) - cle.get(x));
    const k = etat.mains[adv].length;
    const mains = etat.mains.slice();
    mains[adv] = ordre.slice(0, k).sort(comparerTuiles);
    const reste = ordre.slice(k);
    rng.shuffle(reste);
    return { ...etat, mains, stock: reste };
}