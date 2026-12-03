import assert from "node:assert/strict";
import { test } from "node:test";

import { Alea } from "../domino/alea.js";
import { TOUTES, actions, coups, jouer, nouvellePartie, poser } from "../domino/regles.js";

test("28 tuiles et mains disjointes", () => {
    assert.equal(TOUTES.length, 28);
    const e = nouvellePartie(new Alea(0));
    assert.equal(e.mains[0].length, 7);
    assert.equal(e.mains[1].length, 7);
    assert.equal(e.stock.length, 14);
    const toutes = [...e.mains[0], ...e.mains[1], ...e.stock].map((t) => t.join("-"));
    assert.equal(new Set(toutes).size, 28);
    // le plus gros double ouvre
    assert.ok(e.mains[e.joueur].some((t) => t[0] === e.ouverture[0] && t[1] === e.ouverture[1]));
});

test("poser met à jour les bouts", () => {
    assert.deepEqual(poser(null, [2, 5], null), [2, 5]);
    assert.deepEqual(poser([2, 5], [5, 6], "D"), [2, 6]);
    assert.deepEqual(poser([2, 5], [1, 2], "G"), [1, 5]);
});

test("les coups respectent les bouts", () => {
    let e = nouvellePartie(new Alea(1));
    e = jouer(e, actions(e)[0]);
    const [g, d] = e.bouts;
    for (const [, t, c] of coups(e)) {
        const bout = c === "G" ? g : d;
        assert.ok(t.includes(bout));
    }
});