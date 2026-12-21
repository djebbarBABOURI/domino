// WebSocket pour Vercel : les salles sont dans Redis, partagées entre toutes les instances.
import { randomUUID } from "node:crypto";
import { createServer } from "node:http";
import Redis from "ioredis";
import { WebSocket, WebSocketServer } from "ws";

import { Salle } from "../serveur.js";

const URL_REDIS = process.env.REDIS_CONX_REDIS_URL || process.env.REDIS_CONX_KV_URL
    || process.env.REDIS_URL || process.env.KV_URL;
const redis = URL_REDIS ? new Redis(URL_REDIS) : null;
const abonne = redis ? redis.duplicate() : null;
redis?.on("error", (e) => console.error("Redis :", e.message));
abonne?.on("error", (e) => console.error("Redis :", e.message));

const DUREE_S = 6 * 3600; // une salle expire après 6 h sans activité
const CANAL = "domino:maj";
const cle = (code) => `domino:salle:${code}`;
const locaux = new Map(); // code -> clients connectés à CETTE instance
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const envoyer = (ws, o) => ws.readyState === WebSocket.OPEN && ws.send(JSON.stringify(o));

// ----- salle <-> JSON -----
function exporter(s, jetons, presence) {
    const { scores, manche, etat, cible } = s.partie;
    const { code, mode, niveau, noms, phase, ids, journal, resultat, aide } = s;
    return JSON.stringify({
        code, mode, niveau, noms, phase, ids, journal, resultat, aide,
        prets: [...s.prets], partie: { scores, manche, etat, cible }, jetons, presence,
    });
}

function importer(texte) {
    const d = JSON.parse(texte);
    const s = new Salle(d.code, d.mode, d.niveau, d.partie.cible);
    const { noms, phase, ids, journal, resultat, aide } = d;
    Object.assign(s, { noms, phase, ids, journal, resultat, aide, prets: new Set(d.prets) });
    Object.assign(s.partie, d.partie);
    s.joueurs = d.presence.map((p) => (p ? true : null));
    s.diffuser = () => { }; // la diffusion passe par Redis
    s.lancerIA = () => { }; // l'IA est lancée plus bas
    return { s, jetons: d.jetons, presence: d.presence };
}

/** Charge la salle sous verrou, applique f, sauvegarde et prévient toutes les instances. */
async function modifier(code, f) {
    const verrou = `domino:verrou:${code}`;
    const moi = randomUUID();
    for (let i = 0; !(await redis.set(verrou, moi, "PX", 30000, "NX")); i++) {
        if (i > 600) throw new Error("salle occupée");
        await pause(50);
    }
    try {
        const texte = await redis.get(cle(code));
        if (!texte) return null;
        const salle = importer(texte);
        const retour = f(salle);
        if (retour !== false) {
            await redis.set(cle(code), exporter(salle.s, salle.jetons, salle.presence), "EX", DUREE_S);
            await redis.publish(CANAL, code);
        }
        return salle;
    } finally {
        await redis.eval(
            "if redis.call('get',KEYS[1])==ARGV[1] then return redis.call('del',KEYS[1]) end", 1, verrou, moi);
    }
}

// ----- diffusion : chaque instance envoie leur vue à ses propres clients -----
let file = Promise.resolve();
async function diffuser(code) {
    const clients = locaux.get(code);
    if (!clients?.size) return;
    const texte = await redis.get(cle(code));
    if (!texte) return;
    const { s } = importer(texte);
    for (const c of clients) envoyer(c.ws, s.vue(c.j));
}
abonne?.on("message", (_, code) => {
    file = file.then(() => diffuser(code)).catch((e) => console.error(e));
});
let pret;
const abonnement = () => (pret ??= abonne.subscribe(CANAL));

// ----- IA : tourne sur l'instance du joueur humain -----
async function boucleIA(c) {
    if (c.ia) return;
    c.ia = true;
    try {
        while (c.ws.readyState === WebSocket.OPEN) {
            const texte = await redis.get(cle(c.code));
            if (!texte) return;
            const d = JSON.parse(texte);
            if (d.mode !== "ia" || d.phase !== "jeu" || d.partie.etat.joueur !== 1) return;
            await pause(900);
            await modifier(c.code, ({ s }) => {
                if (s.phase !== "jeu" || s.partie.etat.joueur !== 1) return false;
                s.appliquer(s.choisirIA());
            });
        }
    } finally {
        c.ia = false;
    }
}

// ----- messages d'un client -----
const nomPropre = (m, defaut) => (String(m.nom || defaut).trim() || defaut).slice(0, 16);
const nouveauCode = () =>
    Array.from({ length: 4 }, () => String.fromCharCode(65 + Math.floor(Math.random() * 26))).join("");

async function installer(c, code, j, jeton) {
    Object.assign(c, { code, j });
    if (!locaux.has(code)) locaux.set(code, new Set());
    locaux.get(code).add(c);
    envoyer(c.ws, { t: "session", code, jeton });
    await diffuser(code);
}

async function traiter(c, m) {
    await abonnement();
    const refus = (msg) => envoyer(c.ws, { t: "erreur", msg });
    if (c.code) {
        let erreur;
        await modifier(c.code, ({ s }) => {
            s.erreur = (_, msg) => { erreur = msg; };
            s.joueurs[c.j] = c.ws; // pour la réponse directe à « aide »
            s.commande(c.j, m);
            if (erreur) return false;
        });
        if (erreur) refus(erreur);
    } else if (m.t === "creer") {
        const mode = m.mode === "ia" ? "ia" : "ami";
        const niveau = ["facile", "moyen", "difficile"].includes(m.niveau) ? m.niveau : "moyen";
        const jeton = randomUUID();
        for (; ;) {
            const s = new Salle(nouveauCode(), mode, niveau, 100);
            s.noms[0] = nomPropre(m, "Joueur 1");
            if (mode === "ia") {
                s.noms[1] = `IA (${niveau})`;
                s.demarrerManche();
            }
            const libre = await redis.set(cle(s.code), exporter(s, [jeton, null], [c.id, null]), "EX", DUREE_S, "NX");
            if (libre) return installer(c, s.code, 0, jeton);
        }
    } else if (m.t === "rejoindre") {
        const code = String(m.code ?? "").toUpperCase();
        const jeton = randomUUID();
        let ok = false;
        await modifier(code, ({ s, jetons, presence }) => {
            if (s.mode !== "ami" || jetons[1]) return false;
            jetons[1] = jeton;
            presence[1] = c.id;
            s.noms[1] = nomPropre(m, "Joueur 2");
            s.demarrerManche();
            ok = true;
        });
        if (!ok) return refus("Salle introuvable ou complète.");
        await installer(c, code, 1, jeton);
    } else if (m.t === "reprendre") {
        const code = String(m.code ?? "");
        let j = -1;
        await modifier(code, ({ jetons, presence }) => {
            j = m.jeton ? jetons.indexOf(m.jeton) : -1;
            if (j < 0) return false;
            presence[j] = c.id;
        });
        if (j < 0) return refus("La partie a expiré.");
        await installer(c, code, j, m.jeton);
    }
}

function connexion(ws) {
    const c = { ws, id: randomUUID(), code: null, j: null, ia: false };
    let suite = Promise.resolve(); // messages traités un par un
    ws.on("message", (brut) => {
        suite = suite.then(async () => {
            let m;
            try { m = JSON.parse(brut.toString()); } catch { return; }
            if (!m || typeof m !== "object") return;
            if (!redis) return envoyer(ws, { t: "erreur", msg: "Redis n’est pas configuré sur Vercel." });
            await traiter(c, m);
            if (c.code) boucleIA(c).catch((e) => console.error("IA :", e));
        }).catch((e) => {
            console.error(e);
            envoyer(ws, { t: "erreur", msg: "Erreur du serveur." });
        });
    });
    ws.on("close", () => {
        suite = suite.then(async () => {
            if (!c.code) return;
            locaux.get(c.code)?.delete(c);
            if (!locaux.get(c.code)?.size) locaux.delete(c.code);
            await modifier(c.code, ({ presence }) => {
                if (presence[c.j] !== c.id) return false;
                presence[c.j] = null;
            });
        }).catch((e) => console.error(e));
    });
    ws.on("error", () => { });
}

const server = createServer();
new WebSocketServer({ server }).on("connection", connexion);

export default server;