/** Problème à un joueur : poser TOUTES les tuiles de sa main en une chaîne.
 *
 * je le formule comme un problème de recherche dans un espace d'états :
 *   - état   : { restantes, bouts } (tuiles restantes, bouts de la chaîne)
 *   - action : poser une tuile à gauche ou à droite
 *   - coût   : points qui restent en main après la pose
 *              (on veut donc poser les grosses tuiles le plus tôt possible)
 *   - but    : plus aucune tuile en main
 *
 * Chaque état porte une clé numérique `cle` qui l'identifie (masque des tuiles
 * restantes + bouts)
 */
import { TOUTES, autreCote, comparerTuiles, cotes, numero, points, poser, sommePoints } from "./regles.js";

const SANS_BOUTS = 49;

function creerEtat(restantes, bouts) {
    let masque = 0;
    for (const t of restantes) masque |= 1 << numero(t);
    const cle = (masque >>> 0) * 50 + (bouts === null ? SANS_BOUTS : bouts[0] * 7 + bouts[1]);
    return { restantes, bouts, cle };
}

export class ProblemeChaine {
    constructor(main) {
        this.main = main.slice().sort(comparerTuiles);
    }

    etatInitial() {
        return creerEtat(this.main, null);
    }

    estBut(etat) {
        return etat.restantes.length === 0;
    }

    /** Génère [action, nouvelEtat, cout]. */
    *successeurs(etat) {
        const { restantes, bouts } = etat;
        const total = sommePoints(restantes);
        for (let i = 0; i < restantes.length; i++) {
            // restantes est déjà trié : on garde cet ordre dans les successeurs
            const t = restantes[i];
            const sans = [...restantes.slice(0, i), ...restantes.slice(i + 1)];
            for (const c of cotes(t, bouts)) {
                yield [[t, c], creerEtat(sans, poser(bouts, t, c)), total - points(t)];
            }
        }
    }
}

/** Main de n tuiles qui peut forcément former une chaîne (on construit la chaîne). */
export function genererMainSolvable(n, rng) {
    for (; ;) {
        let bout = rng.randrange(7);
        const dispo = TOUTES.slice();
        const chaine = [];
        while (chaine.length < n) {
            const candidates = dispo.filter((t) => t[0] === bout || t[1] === bout);
            if (!candidates.length) break;
            const t = rng.choice(candidates);
            dispo.splice(dispo.indexOf(t), 1);
            chaine.push(t);
            bout = autreCote(t, bout);
        }
        if (chaine.length === n) {
            rng.shuffle(chaine);
            return chaine;
        }
    }
}