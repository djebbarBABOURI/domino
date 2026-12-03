# Domino et recherche en IA

Mini-projet d'IA : j'ai appliqué les algorithmes de parcours et les heuristiques au jeu de domino.


## tests

- On teste l'initialisation d'une partie, la distribution des tuiles aux joueurs et la sélection du joueur qui commence.
```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/regles.js')]).then(([{Alea},r])=>{const e=r.nouvellePartie(new Alea(0));console.log(e.mains.map(m=>m.length),e.stock.length);console.log('ouvre :',e.joueur,e.ouverture)})"
```

resultat attendu :
[ 7, 7 ] 14
ouvre : 1 [ 5, 5 ]

- On teste la génération des actions possibles au début d'une partie de domino.
```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/regles.js')]).then(([{Alea},r])=>{const e=r.nouvellePartie(new Alea(0));console.log(JSON.stringify(r.actions(e)))})"
```

Résultat attendu :
[["J",[5,5],null]]

- On teste la pose de la première tuile et la mise à jour du plateau ainsi que le changement de joueur.

 ```bash 
 node -e "Promise.all([import('./domino/alea.js'),import('./domino/regles.js')]).then(([{Alea},r])=>{let e=r.nouvellePartie(new Alea(1));e=r.jouer(e,r.actions(e)[0]);console.log(e.bouts,JSON.stringify(e.chaine),'joueur',e.joueur)})"
```

 Resultat attendu :
[ 6, 6 ] [[6,6]] joueur 0

- On teste le déroulement complet d'une manche jusqu'à sa fin, puis la détermination du gagnant et le calcul des points.

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/regles.js')]).then(([{Alea},r])=>{const rng=new Alea(2);let e=r.nouvellePartie(rng);while(r.estFinal(e)===false)e=r.jouer(e,rng.choice(r.actions(e)));console.log('gagnant',r.gagnant(e),'[gagnant, points]',r.pointsManche(e))})"
```

Résultat attendu :
gagnant 1 [gagnant, points] [ 1, 23 ]