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



/** Vrai si toutes les tuiles restantes peuvent encore se rattacher aux bouts.
 *
 * On part des valeurs des bouts et on ajoute les valeurs des tuiles qui s'y
 * accrochent, de proche en proche. Une tuile « isolée » rend le but impossible.
 */
export function accessible(etat) {
  const { restantes, bouts } = etat;
  if (bouts === null || !restantes.length) return true;
  const vus = new Set(bouts);
  let change = true;
  while (change) {
    change = false;
    for (const [a, b] of restantes) {
      if (vus.has(a) !== vus.has(b)) {
        vus.add(a);
        vus.add(b);
        change = true;
      }
    }
  }
  return restantes.every(([a]) => vus.has(a));
}

/** h_relaxe + détection des impasses (h infinie = on élague l'état). */
export function hFaisable(etat) {
  if (!accessible(etat)) return INF;
  return hRelaxe(etat);
}