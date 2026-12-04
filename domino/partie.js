/** Une partie = plusieurs manches, jusqu'à ce qu'un joueur atteigne la cible (100 points). */
import { nouvellePartie, pointsManche } from "./regles.js";

export class Partie {
    constructor(rng, cible = 100) {
        this.rng = rng;
        this.cible = cible;
        this.scores = [0, 0];
        this.manche = 0;
        this.etat = null;
    }

    nouvelleManche() {
        this.manche += 1;
        this.etat = nouvellePartie(this.rng);
    }

    /** Ajoute les points de la manche ; renvoie [gagnant, points]. */
    terminerManche() {
        const [g, p] = pointsManche(this.etat);
        if (g >= 0) this.scores[g] += p;
        return [g, p];
    }

    finie() {
        return Math.max(...this.scores) >= this.cible;
    }

    vainqueur() {
        const [a, b] = this.scores;
        return a > b ? 0 : b > a ? 1 : -1;
    }

    recommencer() {
        this.scores = [0, 0];
        this.manche = 0;
    }
}