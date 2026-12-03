/** Jeu à deux joueurs : Minimax, élagage alpha-bêta et agents.
 *
 * La main de l'adversaire est cachée : on la tire au hasard parmi les mains
 * possibles (voir regles.mondePossible), on cherche dans chaque « monde » avec
 * alpha-bêta, puis on additionne les scores de chaque coup.
 */
import { actions, estFinal, gagnant, jouer, sommePoints } from "./regles.js";

export const INF = Infinity;

/** Heuristique : positive si la position est bonne pour 'moi'. */
export function evaluer(etat, moi) {
  if (estFinal(etat)) {
    const g = gagnant(etat);
    return g === -1 ? 0 : g === moi ? 1000 : -1000;
  }
  const adv = 1 - moi;
  const pm = sommePoints(etat.mains[moi]);
  const pa = sommePoints(etat.mains[adv]);
  // moins de points et moins de tuiles en main = mieux
  return pa - pm + 3 * (etat.mains[adv].length - etat.mains[moi].length);
}

/** stats est un tableau [compteur] incrémenté à chaque nœud visité. */
export function minimax(etat, prof, moi, stats) {
  stats[0]++;
  if (prof === 0 || estFinal(etat)) return evaluer(etat, moi);
  const valeurs = actions(etat).map((a) => minimax(jouer(etat, a), prof - 1, moi, stats));
  return etat.joueur === moi ? Math.max(...valeurs) : Math.min(...valeurs);
}