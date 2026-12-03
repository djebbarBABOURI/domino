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