import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";

import { WebSocket, WebSocketServer } from "ws";

import { Alea } from "../domino/alea.js";
import { handler } from "../serveur.js";
import { evaluerAide } from "../domino/aide.js";
/** Démarre un serveur WebSocket sur un port libre et renvoie [serveur, url]. */
async function demarrer() {
    const wss = new WebSocketServer({ port: 0, host: "localhost" });
    wss.on("connection", handler);
    await once(wss, "listening");
    return [wss, `ws://localhost:${wss.address().port}`];
}

/** Client de test : file de messages reçus, et attente d'un message d'un type donné. */
async function connecter(url) {
    const ws = new WebSocket(url);
    const recus = [];
    const attentes = [];
    ws.on("message", (brut) => {
        recus.push(JSON.parse(brut.toString()));
        for (const f of attentes.splice(0)) f();
    });
    await once(ws, "open");
    const recevoir = async (t = "etat") => {
        const limite = Date.now() + 5000;
        for (; ;) {
            const i = recus.findIndex((m) => m.t === t);
            if (i >= 0) return recus.splice(i, 1)[0];
            if (Date.now() > limite) throw new Error(`message « ${t} » non reçu`);
            await new Promise((resolve) => {
                attentes.push(resolve);
                setTimeout(resolve, 100);
            });
        }
    };
    const envoyer = (o) => ws.send(JSON.stringify(o));
    return { ws, recevoir, envoyer };
}

function coupAuHasard(v, rng) {
    if (v.doit_piocher) return { t: "piocher", i: rng.randrange(v.stock_ids.length) };
    if (v.doit_passer) return { t: "passer" };
    const cle = rng.choice(Object.keys(v.coups));
    return { t: "jouer", tuile: cle.split("-").map(Number), cote: rng.choice(v.coups[cle]) };
}

test("deux joueurs jusqu'à 100 points, sans voir la main adverse", async () => {
    const rng = new Alea(1);
    const [wss, url] = await demarrer();
    const a = await connecter(url);
    const b = await connecter(url);
    try {
        a.envoyer({ t: "creer", mode: "ami", nom: "Ana" });
        const va = await a.recevoir();
        assert.equal(va.phase, "attente");
        b.envoyer({ t: "rejoindre", code: va.code, nom: "Ben" });
        let vues = [await a.recevoir(), await b.recevoir()];
        for (; ;) {
            for (const v of vues) {
                assert.ok(!("mains" in v), "le serveur ne doit pas envoyer toutes les mains");
                assert.ok(Array.isArray(v.main));
            }
            if (vues[0].phase === "fin_match") {
                assert.ok(Math.max(...vues[0].scores) >= 100);
                return;
            }
            if (vues[0].phase === "fin_manche") {
                a.envoyer({ t: "suivante" });
                b.envoyer({ t: "suivante" });
                vues = [await a.recevoir(), await b.recevoir()];
                // le 1er « prêt » déclenche une vue d'attente : on attend la manche suivante
                while (vues[0].phase === "fin_manche" || vues[1].phase === "fin_manche") {
                    vues = [await a.recevoir(), await b.recevoir()];
                }
                continue;
            }
            const j = vues[0].tour;
            [a, b][j].envoyer(coupAuHasard(vues[j], rng));
            vues = [await a.recevoir(), await b.recevoir()];
        }
    } finally {
        a.ws.close();
        b.ws.close();
        wss.close();
    }
});

test("un coup illégal est refusé", async () => {
    const [wss, url] = await demarrer();
    const a = await connecter(url);
    try {
        a.envoyer({ t: "creer", mode: "ia", niveau: "facile", nom: "Ana" });
        let v = await a.recevoir();
        if (v.tour === 1) v = await a.recevoir(); // l'IA ouvre : on attend son coup
        a.envoyer({ t: "jouer", tuile: [9, 9], cote: null });
        assert.equal((await a.recevoir("erreur")).msg, "Coup illégal.");
    } finally {
        a.ws.close();
        wss.close();
    }
});

test("rejoindre une salle inconnue renvoie une erreur", async () => {
    const [wss, url] = await demarrer();
    const a = await connecter(url);
    try {
        a.envoyer({ t: "rejoindre", code: "ZZZZ", nom: "Ana" });
        assert.equal((await a.recevoir("erreur")).msg, "Salle introuvable ou complète.");
    } finally {
        a.ws.close();
        wss.close();
    }
});


test("aide de l'IA : chance de gagner propre à chaque joueur, refusée contre l'IA", async () => {
    const rng = new Alea(2);
    const [wss, url] = await demarrer();
    const a = await connecter(url);
    const b = await connecter(url);
    const c = await connecter(url);
    try {
        a.envoyer({ t: "creer", mode: "ami", nom: "Ana" });
        const va = await a.recevoir();
        b.envoyer({ t: "rejoindre", code: va.code, nom: "Ben" });
        let vues = [await a.recevoir(), await b.recevoir()];
        assert.equal(vues[0].aide_dispo, true);
        assert.ok(!("aide" in vues[0]) && !("aide" in vues[1]), "pas d'aide tant qu'on ne la demande pas");

        // Ben demande l'aide : lui seul reçoit une nouvelle vue, avec la chance et le conseil
        b.envoyer({ t: "aide", actif: true });
        const vb = await b.recevoir();
        assert.equal(vb.aide_active, true);
        assert.ok(vb.aide.chance >= 0 && vb.aide.chance <= 1);
        if (vb.tour === 1) assert.ok(vb.aide.conseil, "un conseil quand c'est son tour");

        // un coup est joué : l'aide de Ben est recalculée, Ana n'en a toujours pas
        const j = vb.tour;
        [a, b][j].envoyer(coupAuHasard(j === 1 ? vb : vues[0], rng));
        vues = [await a.recevoir(), await b.recevoir()];
        assert.ok("aide" in vues[1] && !("aide" in vues[0]));

        // Ben coupe son aide
        b.envoyer({ t: "aide", actif: false });
        const vb2 = await b.recevoir();
        assert.ok(!("aide" in vb2));
        assert.equal(vb2.aide_active, false);

        // contre l'IA : refusée
        c.envoyer({ t: "creer", mode: "ia", niveau: "facile", nom: "Cat" });
        const vc = await c.recevoir();
        assert.equal(vc.aide_dispo, false);
        c.envoyer({ t: "aide", actif: true });
        assert.equal((await c.recevoir("erreur")).msg, "L’aide de l’IA n’est disponible qu’entre amis.");
    } finally {
        a.ws.close();
        b.ws.close();
        c.ws.close();
        wss.close();
    }
});