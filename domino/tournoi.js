/** Parties entre agents et statistiques. */
import { estFinal, gagnant, jouer, nouvellePartie } from "./regles.js";

export function jouerPartie(agents, rng, etat = null) {
    etat = etat || nouvellePartie(rng);
    while (!estFinal(etat)) etat = jouer(etat, agents[etat.joueur](etat, rng));
    return gagnant(etat);
}

/** Score de a contre b (victoire = 1, égalité = 0,5). Les places sont alternées. */
export function duel(a, b, parties, rng) {
    let score = 0;
    for (let i = 0; i < parties; i++) {
        const agents = i % 2 === 0 ? [a, b] : [b, a];
        const g = jouerPartie(agents, rng);
        if (g === -1) score += 0.5;
        else if (agents[g] === a) score += 1;
    }
    return score / parties;
}


/** Intervalle de confiance à 95 % d'une proportion. */
export function intervalleWilson(p, n, z = 1.96) {
    const centre = (p + (z * z) / (2 * n)) / (1 + (z * z) / n);
    const demi = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n);
    return [centre - demi, centre + demi];
}