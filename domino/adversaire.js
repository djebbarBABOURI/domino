/** Jeu à deux joueurs : Minimax, élagage alpha-bêta et agents.
 *
 * La main de l'adversaire est cachée : on la tire au hasard parmi les mains
 * possibles (voir regles.mondePossible), on cherche dans chaque « monde » avec
 * alpha-bêta, puis on additionne les scores de chaque coup.
 */
import { actions, estFinal, gagnant, jouer, mondePossible, points, sommePoints } from "./regles.js";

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

const pointsAction = (a) => (a[0] === "J" ? points(a[1]) : 0);

/** Les grosses tuiles d'abord : ça améliore les coupures alpha-bêta. */
const ordonner = (acts) => acts.slice().sort((a, b) => pointsAction(b) - pointsAction(a));

/** stats est un tableau [compteur] incrémenté à chaque nœud visité. */
export function minimax(etat, prof, moi, stats) {
  stats[0]++;
  if (prof === 0 || estFinal(etat)) return evaluer(etat, moi);
  const valeurs = actions(etat).map((a) => minimax(jouer(etat, a), prof - 1, moi, stats));
  return etat.joueur === moi ? Math.max(...valeurs) : Math.min(...valeurs);
}

export function alphabeta(etat, prof, alpha, beta, moi, stats) {
  stats[0]++;
  if (prof === 0 || estFinal(etat)) return evaluer(etat, moi);
  if (etat.joueur === moi) {
    let v = -INF;
    for (const a of ordonner(actions(etat))) {
      v = Math.max(v, alphabeta(jouer(etat, a), prof - 1, alpha, beta, moi, stats));
      alpha = Math.max(alpha, v);
      if (alpha >= beta) break; // coupure bêta
    }
    return v;
  }
  let v = INF;
  for (const a of ordonner(actions(etat))) {
    v = Math.min(v, alphabeta(jouer(etat, a), prof - 1, alpha, beta, moi, stats));
    beta = Math.min(beta, v);
    if (alpha >= beta) break; // coupure alpha
  }
  return v;
}

// ---------- agents : fonction (etat, rng) -> action ----------

export const agentAleatoire = (etat, rng) => rng.choice(actions(etat));

/** Pose toujours la tuile qui a le plus de points. */
export function agentGlouton(etat) {
  let meilleure = null;
  for (const a of actions(etat)) {
    if (meilleure === null || pointsAction(a) > pointsAction(meilleure)) meilleure = a;
  }
  return meilleure;
}


/** Agent alpha-bêta : cherche dans `mondes` mains adverses tirées au hasard. */
export function agentAlphaBeta(profondeur = 4, mondes = 4) {
  return (etat, rng) => {
    const acts = actions(etat);
    if (acts.length === 1) return acts[0];
    const moi = etat.joueur;
    const scores = new Array(acts.length).fill(0);
    for (let m = 0; m < mondes; m++) {
      const monde = mondePossible(etat, moi, rng);
      acts.forEach((a, i) => {
        scores[i] += alphabeta(jouer(monde, a), profondeur - 1, -INF, INF, moi, [0]);
      });
    }
    let best = 0;
    for (let i = 1; i < acts.length; i++) if (scores[i] > scores[best]) best = i;
    return acts[best];
  };
}