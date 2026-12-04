/** Point d'entrée : node main.js {puzzle,elagage,duel} [options] */
import { parseArgs } from "node:util";
import { INF, agentAleatoire, agentAlphaBeta, agentGlouton, alphabeta, minimax } from "./domino/adversaire.js";

import { Alea } from "./domino/alea.js";
import { hFaisable, hRelaxe } from "./domino/heuristiques.js";
import { ProblemeChaine, genererMainSolvable } from "./domino/puzzle.js";
import { astar, bfs, dfs, gloutonne, ucs } from "./domino/recherche.js";
import { actions, jouer, nouvellePartie } from "./domino/regles.js";
import { duel, intervalleWilson } from "./domino/tournoi.js";

/** Nombre à d décimales, arrondi comme Python (moitié vers le pair sur les égalités exactes). */
function fixe(x, d) {
    const long = x.toFixed(d + 30);
    if (/50{29}$/.test(long)) {
        const coupe = long.slice(0, -30).replace(/\.$/, "");
        return Number(coupe.slice(-1)) % 2 === 0 ? coupe : x.toFixed(d);
    }
    return x.toFixed(d);
}

const moyenne = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;

function cmdPuzzle({ n, essais, limite, graine }) {
    const rng = new Alea(graine);
    const algos = {
        BFS: (pb) => bfs(pb, { limite }),
        DFS: (pb) => dfs(pb, { limite }),
        "DFS + élagage": (pb) => dfs(pb, { h: hFaisable, nom: "DFS+", limite }),
        UCS: (pb) => ucs(pb, { limite }),
        Gloutonne: (pb) => gloutonne(pb, { limite }),
        "A* (h relaxée)": (pb) => astar(pb, { h: hRelaxe, limite }),
        "A* (h + impasses)": (pb) => astar(pb, { h: hFaisable, limite }),
    };
    const stats = Object.fromEntries(Object.keys(algos).map((nom) => [nom, []]));
    for (let i = 0; i < essais; i++) {
        const pb = new ProblemeChaine(genererMainSolvable(n, rng));
        for (const [nom, f] of Object.entries(algos)) stats[nom].push(f(pb));
    }
    console.log(`${essais} mains de ${n} tuiles (graine ${graine})\n`);
    console.log(
        "algorithme".padEnd(20) + "résolus".padStart(8) + "coût moy.".padStart(11) + "développés".padStart(12) + "ms".padStart(9),
    );
    for (const [nom, rs] of Object.entries(stats)) {
        const ok = rs.filter((r) => r.chemin !== null);
        if (!ok.length) {
            console.log(nom.padEnd(20) + "0".padStart(8));
            continue;
        }
        console.log(
            nom.padEnd(20) +
            String(ok.length).padStart(5) + "/" + String(rs.length).padEnd(2) +
            fixe(moyenne(ok.map((r) => r.cout)), 1).padStart(11) +
            fixe(moyenne(ok.map((r) => r.developpes)), 0).padStart(12) +
            fixe(1000 * moyenne(ok.map((r) => r.temps)), 1).padStart(9),
        );
    }
}

function cmdElagage({ profondeur, positions, graine }) {
    const rng = new Alea(graine);
    let nm = 0;
    let na = 0;
    for (let i = 0; i < positions; i++) {
        let etat = nouvellePartie(rng);
        etat = jouer(etat, actions(etat)[0]); // la table n'est plus vide
        const a = [0];
        const b = [0];
        const vm = minimax(etat, profondeur, etat.joueur, a);
        const va = alphabeta(etat, profondeur, -INF, INF, etat.joueur, b);
        if (vm !== va) throw new Error("alpha-bêta doit donner la même valeur que minimax");
        nm += a[0];
        na += b[0];
    }
    console.log(`profondeur ${profondeur}, ${positions} positions : mêmes valeurs`);
    console.log(`minimax   : ${fixe(nm / positions, 0).padStart(10)} nœuds en moyenne`);
    console.log(
        `alpha-bêta: ${fixe(na / positions, 0).padStart(10)} nœuds en moyenne (${fixe(100 * (1 - na / nm), 0)} % en moins)`,
    );
}

function cmdDuel({ parties, profondeur, mondes, graine }) {
    const rng = new Alea(graine);
    const agents = {
        aleatoire: agentAleatoire,
        glouton: agentGlouton,
        alphabeta: agentAlphaBeta(profondeur, mondes),
    };
    for (const [a, b] of [["glouton", "aleatoire"], ["alphabeta", "aleatoire"], ["alphabeta", "glouton"]]) {
        const p = duel(agents[a], agents[b], parties, rng);
        const [lo, hi] = intervalleWilson(p, parties);
        console.log(`${a.padStart(10)} contre ${b.padEnd(10)}: ${fixe(p, 3)}  IC95 [${fixe(lo, 3)} ; ${fixe(hi, 3)}]`);
    }
}

// ---------- ligne de commande ----------

const COMMANDES = {
    puzzle: {
        aide: "compare BFS/DFS/UCS/gloutonne/A* sur la chaîne",
        defauts: { n: 8, essais: 20, limite: 100000, graine: 1 },
        f: cmdPuzzle,
    },
    elagage: {
        aide: "minimax contre alpha-bêta",
        defauts: { profondeur: 5, positions: 20, graine: 1 },
        f: cmdElagage,
    },
    duel: {
        aide: "tournoi entre agents",
        defauts: { parties: 100, profondeur: 4, mondes: 4, graine: 1 },
        f: cmdDuel,
    },
};

function usage(sortie = console.error) {
    sortie("Point d'entrée : node main.js {puzzle,elagage,duel} [options]\n");
    for (const [nom, c] of Object.entries(COMMANDES)) {
        const opts = Object.entries(c.defauts).map(([k, v]) => `--${k} ${v}`).join("  ");
        sortie(`  ${nom.padEnd(8)} ${c.aide}\n           ${opts}`);
    }
}

function main(argv) {
    const [cmd] = argv;
    if (cmd === "-h" || cmd === "--help") return usage(console.log);
    const commande = COMMANDES[cmd];
    if (!commande) {
        usage();
        process.exit(2);
    }
    let valeurs;
    try {
        const options = Object.fromEntries(Object.keys(commande.defauts).map((k) => [k, { type: "string" }]));
        ({ values: valeurs } = parseArgs({ args: argv.slice(1), options, allowPositionals: false }));
    } catch (e) {
        console.error(`main.js ${cmd}: ${e.message}`);
        process.exit(2);
    }
    const args = { ...commande.defauts };
    for (const [k, v] of Object.entries(valeurs)) {
        if (!/^-?\d+$/.test(v)) {
            console.error(`main.js ${cmd}: --${k} attend un entier (reçu « ${v} »)`);
            process.exit(2);
        }
        args[k] = Number(v);
    }
    commande.f(args);
}

main(process.argv.slice(2));