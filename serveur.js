/** Serveur de jeu : WebSocket (parties en ligne) + fichiers statiques du frontend.
 *
 *     node serveur.js          # HTTP sur :8000, WebSocket sur :8765
 *
 * Le serveur applique toutes les règles : un client ne reçoit que sa propre main
 * (jamais celle de l'adversaire ni l'ordre de la pioche) et ne peut pas tricher.
 */
import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

import { WebSocket, WebSocketServer } from "ws";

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

    // ----- vues -----
    vue(j) {
        const e = this.partie.etat;
        const pa = this.partie;
        const v = {
            t: "etat",
            code: this.code,
            moi: j,
            noms: this.noms,
            mode: this.mode,
            phase: this.phase,
            scores: pa.scores,
            cible: pa.cible,
            manche: pa.manche,
            journal: this.journal.slice(-12),
            adv_connecte: this.mode === "ia" || this.joueurs[1 - j] !== null,
        };
        if (this.phase !== "attente" && e) {
            Object.assign(v, {
                main: e.mains[j].map((t) => [...t]),
                nb_adv: e.mains[1 - j].length,
                stock_ids: this.ids,
                chaine: e.chaine.map((t) => [...t]),
                centre: e.centre,
                bouts: e.bouts ? [...e.bouts] : null,
                tour: e.joueur,
            });
            if (this.phase === "jeu" && e.joueur === j) {
                const cp = coups(e);
                v.coups = {};
                for (const [, t, c] of cp) (v.coups[`${t[0]}-${t[1]}`] ??= []).push(c);
                v.doit_piocher = !cp.length && e.stock.length > 0;
                v.doit_passer = !cp.length && !e.stock.length;
            }
        }
        if (this.resultat && (this.phase === "fin_manche" || this.phase === "fin_match")) {
            v.resultat = this.resultat;
            v.pret = this.prets.has(j);
        }
        return v;
    }

    diffuser() {
        this.joueurs.forEach((ws, j) => {
            if (ws !== null) envoyer(ws, this.vue(j));
        });
    }

    erreur(j, msg) {
        envoyer(this.joueurs[j], { t: "erreur", msg });
    }
}