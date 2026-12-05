import assert from "node:assert/strict";
import { test } from "node:test";

import { Alea } from "../domino/alea.js";
import { Partie } from "../domino/partie.js";
import { actions, estFinal, jouer, pointsManche } from "../domino/regles.js";

test("la partie s'arrête à 100 points", () => {
    const rng = new Alea(11);
    const p = new Partie(rng, 100);
    while (!p.finie()) {
        p.nouvelleManche();
        while (!estFinal(p.etat)) p.etat = jouer(p.etat, rng.choice(actions(p.etat)));
        p.terminerManche();
    }
    assert.ok(Math.max(...p.scores) >= 100 && p.manche >= 2);
    assert.ok([-1, 0, 1].includes(p.vainqueur()));
});

test("points de manche quand une main est vidée", () => {
    const rng = new Alea(12);
    const p = new Partie(rng);
    p.nouvelleManche();
    while (!estFinal(p.etat)) p.etat = jouer(p.etat, rng.choice(actions(p.etat)));
    const [g, pts] = pointsManche(p.etat);
    assert.ok(pts >= 0 && ([0, 1].includes(g) || pts === 0));
});