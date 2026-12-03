/** Heuristiques pour le problème de la chaîne. */
import { points } from "./regles.js";

export const INF = Infinity;

/** h = 0 : A* devient la recherche à coût uniforme. */
export const hZero = () => 0;

/** Borne inférieure du coût restant.
 *
 * On ignore les contraintes d'accrochage et on pose les tuiles par ordre
 * décroissant des points. Cette relaxation fournit une heuristique admissible
 * et cohérente, car elle ne surestime jamais le coût réel.
 */
export function hRelaxe(etat) {
    const pts = etat.restantes.map(points);
    let reste = pts.reduce((s, p) => s + p, 0);
    let h = 0;
    for (const p of pts.sort((a, b) => b - a)) {
        reste -= p;
        h += reste;
    }
    return h;
}