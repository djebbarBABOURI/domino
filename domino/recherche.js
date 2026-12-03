/** Algorithmes de recherche non informés (BFS, DFS, coût uniforme) 
 * et informés (gloutonne, A*) sur un problème défini par etatInitial, estBut et successeurs.
 * Tous renvoient un Resultat avec le nombre de nœuds développés.
 * Les états sont identifiés par leur propriété `cle`.
 */
import { INF, hFaisable, hRelaxe, hZero } from "./heuristiques.js";

/** @typedef {{nom: string, chemin: ?Array, cout: ?number, developpes: number, generes: number, temps: number}} Resultat
 *  developpes : nœuds dont on a généré les successeurs ; generes : successeurs construits ;
 *  chemin : liste d'actions (null en cas d'échec) ; temps en secondes. */

const maintenant = () => performance.now() / 1000;

function chemin(parents, cle) {
    const actions = [];
    while (parents.get(cle)[0] !== null) {
        const [pere, action] = parents.get(cle);
        actions.push(action);
        cle = pere;
    }
    return actions.reverse();
}

function fin(nom, t0, parents, g, etat, dev, gen) {
    const temps = maintenant() - t0;
    if (etat === null) return { nom, chemin: null, cout: null, developpes: dev, generes: gen, temps };
    return { nom, chemin: chemin(parents, etat.cle), cout: g.get(etat.cle), developpes: dev, generes: gen, temps };
}

/** Parcours en largeur. h sert seulement à élaguer les états morts (h = INF). */
export function bfs(pb, { h = null, limite = 300000 } = {}) {
    const t0 = maintenant();
    const init = pb.etatInitial();
    const parents = new Map([[init.cle, [null, null]]]);
    const g = new Map([[init.cle, 0]]);
    const file = [init];
    let tete = 0;
    let dev = 0;
    let gen = 0;
    while (tete < file.length && dev < limite) {
        const etat = file[tete++];
        if (pb.estBut(etat)) return fin("BFS", t0, parents, g, etat, dev, gen);
        dev++;
        for (const [action, suiv, c] of pb.successeurs(etat)) {
            gen++;
            if (parents.has(suiv.cle) || (h && h(suiv) === INF)) continue;
            parents.set(suiv.cle, [etat.cle, action]);
            g.set(suiv.cle, g.get(etat.cle) + c);
            file.push(suiv);
        }
    }
    return fin("BFS", t0, parents, g, null, dev, gen);
}

/** Parcours en profondeur avec une pile (pas de récursion : la pile d'appels est limitée). */
export function dfs(pb, { h = null, limite = 300000, nom = "DFS" } = {}) {
    const t0 = maintenant();
    const init = pb.etatInitial();
    const parents = new Map([[init.cle, [null, null]]]);
    const g = new Map([[init.cle, 0]]);
    const pile = [init];
    let dev = 0;
    let gen = 0;
    while (pile.length && dev < limite) {
        const etat = pile.pop();
        if (pb.estBut(etat)) return fin(nom, t0, parents, g, etat, dev, gen);
        dev++;
        const enfants = [];
        for (const [action, suiv, c] of pb.successeurs(etat)) {
            gen++;
            if (parents.has(suiv.cle) || (h && h(suiv) === INF)) continue;
            parents.set(suiv.cle, [etat.cle, action]);
            g.set(suiv.cle, g.get(etat.cle) + c);
            enfants.push(suiv);
        }
        for (let i = enfants.length - 1; i >= 0; i--) pile.push(enfants[i]); // le 1er successeur sera exploré en premier
    }
    return fin(nom, t0, parents, g, null, dev, gen);
}


/** Tas binaire minimal sur des entrées [priorité (tableau), ordre d'insertion, état]. */
class Tas {
    constructor() {
        this.a = [];
    }

    get taille() {
        return this.a.length;
    }

    static avant(x, y) {
        for (let i = 0; i < x[0].length; i++) {
            if (x[0][i] !== y[0][i]) return x[0][i] < y[0][i];
        }
        return x[1] < y[1]; // égalité de priorité : le plus ancien d'abord
    }

    push(e) {
        const a = this.a;
        let i = a.push(e) - 1;
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (!Tas.avant(a[i], a[p])) break;
            [a[i], a[p]] = [a[p], a[i]];
            i = p;
        }
    }

    pop() {
        const a = this.a;
        const haut = a[0];
        const dernier = a.pop();
        if (a.length) {
            a[0] = dernier;
            let i = 0;
            for (; ;) {
                const l = 2 * i + 1;
                const r = l + 1;
                let m = i;
                if (l < a.length && Tas.avant(a[l], a[m])) m = l;
                if (r < a.length && Tas.avant(a[r], a[m])) m = r;
                if (m === i) break;
                [a[i], a[m]] = [a[m], a[i]];
                i = m;
            }
        }
        return haut;
    }
}

/** Squelette commun à UCS, gloutonne et A* : on développe l'état de priorité minimale. */
function meilleurDAbord(nom, pb, h, priorite, rouvrir, limite) {
    const t0 = maintenant();
    const init = pb.etatInitial();
    const parents = new Map([[init.cle, [null, null]]]);
    const g = new Map([[init.cle, 0]]);
    let cpt = 0; // départage les égalités sans comparer les états
    const tas = new Tas();
    tas.push([priorite(0, h(init)), cpt++, init]);
    const fermes = new Set();
    let dev = 0;
    let gen = 0;
    while (tas.taille && dev < limite) {
        const etat = tas.pop()[2];
        if (fermes.has(etat.cle)) continue;
        fermes.add(etat.cle);
        if (pb.estBut(etat)) return fin(nom, t0, parents, g, etat, dev, gen);
        dev++;
        for (const [action, suiv, c] of pb.successeurs(etat)) {
            gen++;
            const hs = h(suiv);
            if (hs === INF) continue;
            const ng = g.get(etat.cle) + c;
            if (!g.has(suiv.cle) || (rouvrir && ng < g.get(suiv.cle))) {
                g.set(suiv.cle, ng);
                parents.set(suiv.cle, [etat.cle, action]);
                tas.push([priorite(ng, hs), cpt++, suiv]);
            }
        }
    }
    return fin(nom, t0, parents, g, null, dev, gen);
}


/** Coût uniforme : f = g. */
export const ucs = (pb, { limite = 300000 } = {}) =>
    meilleurDAbord("UCS", pb, hZero, (g) => [g], true, limite);

/** Meilleur d'abord glouton : f = h (rapide mais pas optimal). */
export const gloutonne = (pb, { h = hFaisable, limite = 300000 } = {}) =>
    meilleurDAbord("Gloutonne", pb, h, (_g, hh) => [hh], false, limite);

/** A* : f = g + h. Optimal si h est admissible. À f égal on préfère le plus petit h. */
export const astar = (pb, { h = hRelaxe, nom = "A*", limite = 300000 } = {}) =>
    meilleurDAbord(nom, pb, h, (g, hh) => [g + hh, hh], true, limite);