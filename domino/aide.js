import { agentGlouton } from "./adversaire.js";
import { actions, estFinal, gagnant, jouer, mondePossible, points } from "./regles.js";

/** 1 si `moi` gagne la manche, 0 s'il la perd, 0,5 en cas d'égalité. */
function terminer(etat, moi) {
    while (!estFinal(etat)) etat = jouer(etat, agentGlouton(etat));
    const g = gagnant(etat);
    return g === -1 ? 0.5 : g === moi ? 1 : 0;
}

const pointsAction = (a) => (a[0] === "J" ? points(a[1]) : 0);

/**
 * @returns {{chance: number, conseil: ?{t: string, tuile?: number[], cote?: ?string}}}
 *   chance : probabilité (0 à 1) que `moi` gagne la manche en jouant le meilleur coup ;
 *   conseil : le coup conseillé quand c'est son tour (null sinon).
 */
export function evaluerAide(etat, moi, rng, mondes = 150) {
    const acts = etat.joueur === moi ? actions(etat) : [null]; // pas son tour : on regarde juste la position
    const totaux = new Array(acts.length).fill(0);
    for (let m = 0; m < mondes; m++) {
        const monde = mondePossible(etat, moi, rng);
        acts.forEach((a, i) => {
            totaux[i] += terminer(a === null ? monde : jouer(monde, a), moi);
        });
    }
    // meilleur total ; à égalité, la tuile qui a le plus de points
    let best = 0;
    for (let i = 1; i < acts.length; i++) {
        const mieux = totaux[i] > totaux[best];
        const egal = totaux[i] === totaux[best] && acts[i] && pointsAction(acts[i]) > pointsAction(acts[best]);
        if (mieux || egal) best = i;
    }
    const a = acts[best];
    const conseil = a === null ? null : a[0] === "J" ? { t: "J", tuile: [...a[1]], cote: a[2] } : { t: a[0] };
    return { chance: totaux[best] / mondes, conseil };
}