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