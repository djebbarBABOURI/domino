import assert from "node:assert/strict";
import { test } from "node:test";

import { INF, alphabeta, minimax } from "../domino/adversaire.js";
import { Alea } from "../domino/alea.js";
import { actions, jouer, nouvellePartie } from "../domino/regles.js";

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