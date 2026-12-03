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