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
import { evaluerAide } from "./domino/aide.js";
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

export class Salle {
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
        this.aide = [false, false]; // aide[j] : le joueur j a demandé l'aide de l'IA (parties entre amis)
        this.rngAide = new Alea(); // tirages de l'aide, séparés de ceux de la partie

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
            aide_dispo: this.mode === "ami",
            aide_active: this.aide[j],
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
            // chance de gagner et conseil, calculés avec ce que le joueur j sait (jamais la main adverse)
            if (this.phase === "jeu" && this.aide[j]) v.aide = evaluerAide(e, j, this.rngAide);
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

    // ----- actions -----
    appliquer(a) {
        const e = this.partie.etat;
        const nom = this.noms[e.joueur];
        if (a[0] === "J") this.journal.push(`${nom} pose ${a[1][0]}|${a[1][1]}`);
        else if (a[0] === "P") {
            this.ids.splice(a[1], 1);
            this.journal.push(`${nom} pioche`);
        } else this.journal.push(`${nom} passe`);
        this.partie.etat = jouer(e, a);
        if (estFinal(this.partie.etat)) this.terminer();
        this.diffuser();
        this.lancerIA();
    }

    commande(j, m) {
        const t = m.t;
        const e = this.partie.etat;
        if (t === "aide") {
            if (this.mode !== "ami") return this.erreur(j, "L’aide de l’IA n’est disponible qu’entre amis.");
            this.aide[j] = m.actif === true; // chaque joueur active ou coupe SON aide
            envoyer(this.joueurs[j], this.vue(j));
            return;
        }
        if (t === "jouer" || t === "piocher" || t === "passer") {
            if (this.phase !== "jeu" || e.joueur !== j) return this.erreur(j, "Ce n’est pas votre tour.");
            let a;
            if (t === "jouer") {
                const tuile = Array.isArray(m.tuile) ? m.tuile : [];
                const cote = m.cote ?? null;
                a = coups(e).find((c) => egales(c[1], tuile) && c[2] === cote);
                if (!a) return this.erreur(j, "Coup illégal.");
            } else if (t === "piocher") {
                const i = m.i;
                if (coups(e).length || !Number.isInteger(i) || i < 0 || i >= e.stock.length) {
                    return this.erreur(j, "Vous ne pouvez pas piocher maintenant.");
                }
                a = ["P", i];
            } else {
                const acts = actions(e);
                if (!(acts.length === 1 && acts[0][0] === "X")) {
                    return this.erreur(j, "Vous avez encore un coup ou une pioche.");
                }
                a = ["X"];
            }
            this.appliquer(a);
        } else if (
            (t === "suivante" || t === "revanche") &&
            this.phase === (t === "suivante" ? "fin_manche" : "fin_match")
        ) {
            this.prets.add(j);
            if (this.mode === "ia" || this.prets.size === 2) {
                if (t === "revanche") this.partie.recommencer();
                this.demarrerManche();
                this.diffuser();
                this.lancerIA();
            } else {
                this.diffuser();
            }
        }
    }


    // ----- IA -----
    lancerIA() {
        if (this.mode === "ia" && this.phase === "jeu" && this.partie.etat.joueur === 1 && !this.iaEnCours) {
            this.boucleIA().catch((err) => console.error("IA :", err));
        }
    }

    choisirIA() {
        const e = this.partie.etat;
        const agent = NIVEAUX[this.niveau];
        const a = agent === null ? this.rng.choice(actions(e)) : agent(e, this.rng);
        return a[0] === "P" ? ["P", this.rng.randrange(e.stock.length)] : a; // elle pioche au hasard
    }

    async boucleIA() {
        this.iaEnCours = true;
        try {
            while (!this.fermee && this.phase === "jeu" && this.partie.etat.joueur === 1 && this.joueurs[0]) {
                await pause(PAUSE_IA_MS);
                if (this.fermee) return;
                this.appliquer(this.choisirIA());
            }
        } finally {
            this.iaEnCours = false;
        }
    }

    depart(j) {
        this.joueurs[j] = null;
        if (this.mode === "ia" || !this.joueurs.some(Boolean)) {
            this.fermee = true; // arrête la boucle de l'IA
            salles.delete(this.code);
        } else {
            this.diffuser();
        }
    }
}

function envoyer(ws, objet) {
    if (ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify(objet));
}

function nouveauCode(rng) {
    for (; ;) {
        let code = "";
        for (let i = 0; i < 4; i++) code += String.fromCharCode(65 + rng.randrange(26));
        if (!salles.has(code)) return code;
    }
}
const rngCodes = new Alea();

const nomPropre = (m, defaut) => (String(m.nom || defaut).trim() || defaut).slice(0, 16);

/** Gère une connexion WebSocket : les messages d'un client sont traités un par un. */
export function handler(ws) {
    let salle = null;
    let j = null;

    const traiter = (m) => {
        const t = m.t;
        if (t === "creer" && !salle) {
            const mode = m.mode === "ia" ? "ia" : "ami";
            const niveau = Object.hasOwn(NIVEAUX, m.niveau) ? m.niveau : "moyen";
            salle = new Salle(nouveauCode(rngCodes), mode, niveau, 100);
            j = 0;
            salle.joueurs[0] = ws;
            salle.noms[0] = nomPropre(m, "Joueur 1");
            if (mode === "ia") {
                salle.noms[1] = `IA (${niveau})`;
                salle.demarrerManche();
            }
            salles.set(salle.code, salle);
            salle.diffuser();
            salle.lancerIA();
        } else if (t === "rejoindre" && !salle) {
            const s = salles.get(String(m.code ?? "").toUpperCase());
            if (!s || s.mode !== "ami" || s.joueurs[1] !== null) {
                envoyer(ws, { t: "erreur", msg: "Salle introuvable ou complète." });
                return;
            }
            salle = s;
            j = 1;
            s.joueurs[1] = ws;
            s.noms[1] = nomPropre(m, "Joueur 2");
            s.demarrerManche();
            s.diffuser();
        } else if (salle) {
            salle.commande(j, m);
        }
    };

    ws.on("message", (brut) => {
        let m;
        try {
            m = JSON.parse(brut.toString());
        } catch {
            return;
        }
        if (estObjet(m)) traiter(m);
    });
    ws.on("close", () => {
        if (salle) salle.depart(j);
    });
    ws.on("error", () => { });
}

// ---------- fichiers statiques ----------

const TYPES = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
};

function servirFichier(req, res) {
    let chemin;
    try {
        chemin = decodeURIComponent(new URL(req.url, "http://x").pathname);
    } catch {
        res.writeHead(400).end("Requête invalide");
        return;
    }
    if (chemin.endsWith("/")) chemin += "index.html";
    const fichier = normalize(join(DOSSIER_FRONTEND, chemin));
    if (!fichier.startsWith(DOSSIER_FRONTEND.endsWith(sep) ? DOSSIER_FRONTEND : DOSSIER_FRONTEND + sep)) {
        res.writeHead(403).end("Interdit");
        return;
    }
    let st;
    try {
        st = statSync(fichier);
    } catch {
        st = null;
    }
    if (!st || !st.isFile()) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" }).end("Introuvable");
        return;
    }
    res.writeHead(200, {
        "Content-Type": TYPES[extname(fichier).toLowerCase()] || "application/octet-stream",
        "Content-Length": st.size,
    });
    createReadStream(fichier).pipe(res);
}

export function lancerHttp(port = PORT_HTTP) {
    const srv = createServer(servirFichier);
    return new Promise((resolve) => srv.listen(port, () => resolve(srv)));
}

export function lancerWs(port = PORT_WS) {
    const wss = new WebSocketServer({ port, host: "0.0.0.0" });
    wss.on("connection", handler);
    return new Promise((resolve) => wss.on("listening", () => resolve(wss)));
}

function adresseLocale() {
    for (const liste of Object.values(networkInterfaces())) {
        for (const i of liste ?? []) if (i.family === "IPv4" && !i.internal) return i.address;
    }
    return "localhost";
}

async function main() {
    await lancerHttp();
    await lancerWs();
    console.log(
        `Jeu sur http://localhost:${PORT_HTTP}  (amis sur le même réseau : http://${adresseLocale()}:${PORT_HTTP})`,
    );
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();