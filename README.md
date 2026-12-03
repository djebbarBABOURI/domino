# Domino et recherche en IA

Mini-projet d'IA : j'ai appliqué les algorithmes de parcours et les heuristiques au jeu de domino.


## tests

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/regles.js')]).then(([{Alea},r])=>{const e=r.nouvellePartie(new Alea(0));console.log(e.mains.map(m=>m.length),e.stock.length);console.log('ouvre :',e.joueur,e.ouverture)})"
```