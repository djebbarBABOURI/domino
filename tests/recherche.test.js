import assert from "node:assert/strict";
import { test } from "node:test";

import { Alea } from "../domino/alea.js";
import { hFaisable, hRelaxe } from "../domino/heuristiques.js";
import { ProblemeChaine, genererMainSolvable } from "../domino/puzzle.js";
import { astar, bfs, dfs, gloutonne, ucs } from "../domino/recherche.js";

function mains(n, k = 15) {
  const rng = new Alea(42);
  return Array.from({ length: k }, () => genererMainSolvable(n, rng));
}

/** Rejoue le chemin depuis l'état initial et vérifie qu'on atteint le but. */
function valide(pb, chemin) {
  let etat = pb.etatInitial();
  for (const action of chemin) {
    const suivant = [...pb.successeurs(etat)].find(
      ([a]) => a[0] === action[0] && a[1] === action[1],
    );
    assert.ok(suivant, "action impossible depuis cet état");
    etat = suivant[1];
  }
  assert.ok(pb.estBut(etat));
}

test("tous les algos trouvent une solution valide", () => {
  for (const main of mains(7)) {
    const pb = new ProblemeChaine(main);
    for (const algo of [bfs, dfs, ucs, gloutonne, astar]) {
      const r = algo(pb);
      assert.notEqual(r.chemin, null);
      valide(pb, r.chemin);
    }
  }
});

test("A* et UCS sont optimaux", () => {
  for (const main of mains(8)) {
    const pb = new ProblemeChaine(main);
    const opt = ucs(pb).cout;
    assert.equal(astar(pb, { h: hRelaxe }).cout, opt);
    assert.equal(astar(pb, { h: hFaisable }).cout, opt);
    assert.ok(dfs(pb).cout >= opt && bfs(pb).cout >= opt);
  }
});

test("l'heuristique est admissible", () => {
  // h(initial) ne doit jamais dépasser le coût optimal
  for (const main of mains(8)) {
    const pb = new ProblemeChaine(main);
    assert.ok(hRelaxe(pb.etatInitial()) <= ucs(pb).cout);
  }
});

test("A* développe moins de nœuds que UCS", () => {
  const ms = mains(9);
  const somme = (f) => ms.reduce((s, m) => s + f(new ProblemeChaine(m)).developpes, 0);
  assert.ok(somme((pb) => astar(pb)) < somme((pb) => ucs(pb)));
});