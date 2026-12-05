/** Serveur de jeu : WebSocket (parties en ligne) + fichiers statiques du frontend.
*/

import { fileURLToPath, pathToFileURL } from "node:url";


import { agentAlphaBeta } from "./domino/adversaire.js";
import { Alea } from "./domino/alea.js";
import { Partie } from "./domino/partie.js";
import { actions, coups, egales, estFinal, jouer } from "./domino/regles.js";

export const PORT_HTTP = 8000;
export const PORT_WS = 8765;
const DOSSIER_FRONTEND = fileURLToPath(new URL("./frontend/", import.meta.url));
const PAUSE_IA_MS = 900;

const NIVEAUX = { facile: null, moyen: agentAlphaBeta(3, 3), difficile: agentAlphaBeta(5, 5) };
export const salles = new Map();

const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const estObjet = (x) => x !== null && typeof x === "object" && !Array.isArray(x);

class Salle {
    constructor(code, mode, niveau, cible) {
        this.code = code;
        this.mode = mode;
        this.niveau = niveau;
        this.rng = new Alea();
        this.partie = new Partie(this.rng, cible);
        this.joueurs = [null, null]; // connexions WebSocket
        this.noms = ["", mode === "ia" ? "IA" : ""];
        this.phase = "attente"; // attente, jeu, fin_manche, fin_match
        this.ids = []; // numéros stables des tuiles de la pioche (affichage)
        this.prets = new Set();
        this.journal = [];
        this.resultat = null;
        this.iaEnCours = false;
        this.fermee = false;
    }

    // ----- manches -----
    demarrerManche() {
        this.partie.nouvelleManche();
        const e = this.partie.etat;
        this.ids = e.stock.map((_, i) => i);
        this.prets.clear();
        this.resultat = null;
        this.phase = "jeu";
        this.journal = [
            `Manche ${this.partie.manche} : ${this.noms[e.joueur]} ouvre avec le ${e.ouverture[0]}|${e.ouverture[1]}`,
        ];
    }

    terminer() {
        const e = this.partie.etat;
        const [g, p] = this.partie.terminerManche();
        this.resultat = {
            gagnant: g,
            points: p,
            mains: e.mains.map((m) => m.map((t) => [...t])),
            bloquee: e.mains[0].length > 0 && e.mains[1].length > 0,
        };
        this.phase = this.partie.finie() ? "fin_match" : "fin_manche";
        if (this.phase === "fin_match") this.resultat.vainqueur = this.partie.vainqueur();
    }

}