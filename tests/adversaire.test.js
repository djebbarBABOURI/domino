import assert from "node:assert/strict";
import { test } from "node:test";

import { INF, agentAlphaBeta, alphabeta, minimax } from "../domino/adversaire.js";
import { Alea } from "../domino/alea.js";
import { TOUTES, actions, estFinal, jouer, mondePossible, nouvellePartie, numero } from "../domino/regles.js";

test("alpha-bêta = minimax, avec moins de nœuds", () => {
    const rng = new Alea(3);
    let tm = 0;
    let ta = 0;
    for (let i = 0; i < 10; i++) {
        let e = nouvellePartie(rng);
        e = jouer(e, actions(e)[0]);
        const a = [0];
        const b = [0];
        assert.equal(minimax(e, 5, e.joueur, a), alphabeta(e, 5, -INF, INF, e.joueur, b));
        tm += a[0];
        ta += b[0];
    }
    assert.ok(ta < tm);
});

test("le monde possible ne triche pas", () => {
    const rng = new Alea(4);
    let e = nouvellePartie(rng);
    e = jouer(e, actions(e)[0]);
    const moi = e.joueur;
    const monde = mondePossible(e, moi, rng);
    assert.equal(monde.mains[1 - moi].length, e.mains[1 - moi].length);
    assert.equal(monde.stock.length, e.stock.length);
    const inconnues = [...monde.mains[1 - moi], ...monde.stock];
    const miennes = new Set(e.mains[moi].map(numero));
    for (const t of inconnues) {
        assert.ok(!miennes.has(numero(t)), "tuile de ma main dans le monde tiré");
        assert.ok(!(e.jouees & (1 << numero(t))), "tuile déjà posée dans le monde tiré");
    }
    assert.equal(new Set(inconnues.map(numero)).size, inconnues.length);
    assert.equal(inconnues.length + e.mains[moi].length + TOUTES.filter((t) => e.jouees & (1 << numero(t))).length, 28);
});

test("l'agent joue toujours un coup légal", () => {
    const rng = new Alea(5);
    const agent = agentAlphaBeta(3, 2);
    let e = nouvellePartie(rng);
    while (!estFinal(e)) {
        const a = agent(e, rng);
        assert.ok(actions(e).some((x) => JSON.stringify(x) === JSON.stringify(a)));
        e = jouer(e, a);
    }
});