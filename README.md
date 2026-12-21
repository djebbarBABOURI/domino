# Domino et recherche en IA (DFS, BFS, A*, Minimax)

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



- On teste la génération d'une main de 6 tuiles réalisable et on vérifie que l'état initial possède bien 6 successeurs possibles. 

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/puzzle.js')]).then(([{Alea},p])=>{const main=p.genererMainSolvable(6,new Alea(1));console.log(JSON.stringify(main));const pb=new p.ProblemeChaine(main);console.log('successeurs de l etat initial :',[...pb.successeurs(pb.etatInitial())].length)})"
```

Résultat attendu :
[[0,2],[1,5],[1,4],[0,4],[4,5],[1,2]]
successeurs de l etat initial : 6



-On teste le calcul de l'heuristique relaxée sur l'état initial du puzzle et on vérifie qu'elle renvoie bien 50.

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/puzzle.js'),import('./domino/heuristiques.js')]).then(([{Alea},p,h])=>{const pb=new p.ProblemeChaine(p.genererMainSolvable(6,new Alea(1)));console.log('h_relaxe(initial) =',h.hRelaxe(pb.etatInitial()))})"
```

Résultat attendu :
h_relaxe(initial) = 50


- On teste l'accessibilité des tuiles depuis les extrémités du plateau et on vérifie qu'une tuile impossible à raccorder renvoie une heuristique infinie.

```bash
node -e "import('./domino/heuristiques.js').then(h=>{console.log(h.accessible({restantes:[[1,2],[2,3]],bouts:[3,3]}),h.accessible({restantes:[[4,5]],bouts:[3,3]}),h.hFaisable({restantes:[[4,5]],bouts:[3,3]}))})"
```

Résultat attendu :
true false Infinity

true false Infinity : la tuile 4-5 ne peut jamais s'accrocher à un bout 3.


-On teste la recherche en largeur (BFS) pour vérifier qu'elle trouve une solution optimale et mesurer son coût, le nombre d'états développés et le nombre d'actions.

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/puzzle.js'),import('./domino/recherche.js')]).then(([{Alea},p,r])=>{const pb=new p.ProblemeChaine(p.genererMainSolvable(6,new Alea(1)));const x=r.bfs(pb);console.log(x.nom,'coût',x.cout,'développés',x.developpes,'actions',x.chemin.length)})"
```

Résultat attendu :
BFS coût 94 développés 81 actions 6



- On compare les recherches BFS et DFS afin de vérifier qu'elles trouvent une solution de même coût et comparer le nombre d'états développés.

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/puzzle.js'),import('./domino/recherche.js')]).then(([{Alea},p,r])=>{const pb=new p.ProblemeChaine(p.genererMainSolvable(6,new Alea(1)));for(const f of [r.bfs,r.dfs]){const x=f(pb);console.log(x.nom,'coût',x.cout,'développés',x.developpes)}})"
```

Résultat attendu :
BFS coût 94 développés 81
DFS coût 94 développés 6



- On compare les cinq algorithmes de recherche (BFS, DFS, UCS, gloutonne et A\*) pour évaluer leurs coûts et leurs performances, notamment l'efficacité de A\* par rapport à UCS.

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/puzzle.js'),import('./domino/recherche.js')]).then(([{Alea},p,r])=>{const pb=new p.ProblemeChaine(p.genererMainSolvable(8,new Alea(1)));for(const f of [r.bfs,r.dfs,r.ucs,r.gloutonne,r.astar]){const x=f(pb);console.log(x.nom.padEnd(9),'coût',String(x.cout).padStart(4),'développés',x.developpes)}})"
```

Résultat attendu :
BFS       coût  238 développés 156
DFS       coût  238 développés 8
UCS       coût  119 développés 60
Gloutonne coût  145 développés 8
A*        coût  119 développés 8

UCS et A* trouvent le même coût optimal ; A* développe beaucoup moins de nœuds.


- On compare Minimax et Alpha-Bêta pour vérifier qu'ils donnent la même évaluation tout en mesurant la réduction du nombre de nœuds explorés grâce à l'élagage Alpha-Bêta.

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/regles.js'),import('./domino/adversaire.js')]).then(([{Alea},r,a])=>{let e=r.nouvellePartie(new Alea(1));e=r.jouer(e,r.actions(e)[0]);const x=[0],y=[0];console.log('minimax   ',a.minimax(e,5,e.joueur,x),x[0],'nœuds');console.log('alpha-bêta',a.alphabeta(e,5,-a.INF,a.INF,e.joueur,y),y[0],'nœuds')})"
```

Résultat attendu :
minimax    -19 38 nœuds
alpha-bêta -19 34 nœuds

Même valeur, bien moins de nœuds visités.

- On teste une partie complète entre un agent glouton et un agent aléatoire pour vérifier le déroulement du jeu et déterminer le gagnant.

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/regles.js'),import('./domino/adversaire.js')]).then(([{Alea},r,a])=>{const rng=new Alea(3);let e=r.nouvellePartie(rng);const ag=[a.agentGlouton,a.agentAleatoire];while(r.estFinal(e)===false)e=r.jouer(e,ag[e.joueur](e,rng));console.log('gagnant :',r.gagnant(e))})"
```

Résultat attendu :
gagnant : 1

- On teste une partie complète entre un agent Alpha-Bêta et un agent aléatoire pour vérifier la prise de décision de l'IA et déterminer le gagnant.

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/regles.js'),import('./domino/adversaire.js')]).then(([{Alea},r,a])=>{const rng=new Alea(4);let e=r.nouvellePartie(rng);const ab=a.agentAlphaBeta(3,2),ag=[ab,a.agentAleatoire];while(r.estFinal(e)===false)e=r.jouer(e,ag[e.joueur](e,rng));console.log('gagnant :',r.gagnant(e))})"
```

Résultat attendu :
gagnant : 0


- On teste un tournoi de 40 parties entre l'agent glouton et l'agent aléatoire pour mesurer le taux de victoire du premier.

```bash
node -e "Promise.all([import('./domino/alea.js'),import('./domino/adversaire.js'),import('./domino/tournoi.js')]).then(([{Alea},a,t])=>{console.log(t.duel(a.agentGlouton,a.agentAleatoire,40,new Alea(1)))})"
```

Résultat attendu :
0.45

- On teste le calcul de l'intervalle de confiance de Wilson pour vérifier la fiabilité statistique d'un taux de victoire de 65 % sur 300 parties.

```bash
node -e "import('./domino/tournoi.js').then(t=>console.log(t.intervalleWilson(0.65,300).map(x=>x.toFixed(3))))"
```

Résultat attendu :
[ '0.594', '0.702' ]


- On compare les performances des algorithmes BFS, DFS et A\* sur 5 puzzles de 8 tuiles, en mesurant leur taux de résolution, le coût moyen, le nombre de nœuds développés et le temps d'exécution.

```bash
node main.js puzzle --n 8 --essais 5
```

Un tableau avec une ligne par algorithme (résolus, coût moyen, nœuds développés, millisecondes). BFS, DFS et A* ne sont pas du tout au même niveau en nœuds développés.

- On teste l'efficacité de l'élagage Alpha-Bêta sur 5 positions à profondeur 5, en vérifiant qu'il conserve les mêmes résultats que Minimax tout en réduisant le nombre de nœuds explorés de 63 %.

```bash
node main.js elagage --profondeur 5 --positions 5
```

Résultat attendu :
profondeur 5, 5 positions : mêmes valeurs
minimax   :        140 nœuds en moyenne
alpha-bêta:         51 nœuds en moyenne (63 % en moins)

- On teste les performances des agents glouton et Alpha-Bêta face à un agent aléatoire et entre eux, sur 20 parties, avec un intervalle de confiance à 95 %.

``` bash
node main.js duel --parties 20 --profondeur 3 --mondes 2
```

Résultat attendu :
glouton contre aleatoire : 0.350  IC95 [0.181 ; 0.567]
 alphabeta contre aleatoire : 0.650  IC95 [0.433 ; 0.819]
 alphabeta contre glouton   : 0.650  IC95 [0.433 ; 0.819]


- On vérifie que le module serveur s'importe correctement et qu'il exporte bien les éléments nécessaires à son fonctionnement.

```bash
node -e "import('./serveur.js').then(m=>console.log(Object.keys(m).join(', ')))"
```

Résultat attendu :
PORT_HTTP, PORT_WS, handler, salles

- On teste le serveur HTTP en vérifiant qu'il démarre correctement et qu'il bloque les tentatives d'accès à des fichiers en dehors du répertoire autorisé.

```bash
node -e "const {spawn}=require('child_process');const s=spawn('node',['serveur.js'],{stdio:'ignore'});setTimeout(async()=>{for(const p of ['/..%2fpackage.json','/']){try{const r=await fetch('http://localhost:8000'+p);console.log(r.status)}catch(e){console.log(e.message)}}s.kill()},1000)"
```

Résultat attendu :
403
404

## Deux problèmes

**1. La chaîne (un joueur, information complète).** Avec une main de *n* tuiles, on veut
les poser toutes en une chaîne. C'est un problème de recherche :

| Élément | Définition |
|---|---|
| État | (tuiles restantes, bouts de la chaîne) |
| Actions | poser une tuile à gauche ou à droite |
| Coût d'une action | points qui restent en main après la pose (on pose les grosses tuiles tôt) |
| But | main vide |

Algorithmes : BFS, DFS, coût uniforme (UCS), gloutonne, A*.

Heuristiques (`domino/heuristiques.js`) :
- `h_relaxe` : on oublie que les tuiles doivent s'accrocher et on les pose par points
  décroissants. C'est la meilleure solution du problème relâché, donc **admissible**
  (et cohérente).
- `h_faisable` : `h_relaxe`, mais infinie si une tuile ne peut plus se rattacher aux bouts
  (impasse), ce qui élague l'état.

**2. La partie à deux (information cachée).** Minimax puis élagage alpha-bêta avec une
évaluation simple (écart de points et de tuiles). Comme la main de l'adversaire est
inconnue, on la tire au hasard parmi les mains possibles (en tenant compte de ses passes),
on lance alpha-bêta dans chaque « monde » et on additionne les scores.


## Utilisation en ligne de commande

```bash
node main.js puzzle --n 10 --essais 30     # compare les algos de recherche
node main.js elagage --profondeur 8        # minimax contre alpha-bêta
node main.js duel --parties 300 --profondeur 6 --mondes 6
npm test                     # règles, recherche, parties, serveur WebSocket
```

## Jouer dans le navigateur

```bash
npm install
npm start        # = node serveur.js, puis ouvrir http://localhost:8000
```

- **Contre l’IA** : trois niveaux (aléatoire, alpha-bêta profondeur 3, alpha-bêta profondeur 5) ;
  l’IA tourne sur le serveur avec le même code que les expériences.
- **Avec un ami** : « Créer une salle » donne un code à 4 lettres et un lien
  (`?salle=ABCD`). L’ami l’ouvre, la partie démarre. Sur le même réseau Wi-Fi, il utilise
  l’adresse IP affichée par le serveur ; sur Internet, il faut exposer les ports 8000 et 8765
  (ou un tunnel).
- Communication par **WebSocket** (port 8765) : le serveur applique toutes les règles et
  n’envoie à chaque joueur que sa propre main. Il ne révèle ni la main adverse ni l’ordre de la
  pioche, et refuse les coups illégaux.
- **Règles** : 7 tuiles chacun et 14 dans la pioche, le plus gros double ouvre. Sans coup
  possible, on **choisit soi-même la tuile à prendre** dans la pioche (tuiles retournées,
  cliquables) jusqu’à pouvoir jouer ; pioche vide, on passe. Une manche gagnée rapporte les
  points de la main de l’adversaire (en cas de blocage, l’écart de points). **La partie s’arrête
  dès qu’un joueur atteint ou dépasse 100 points** (`domino/partie.js`).
- Tuiles dessinées en SVG (ivoire, rivet en laiton, pastilles en creux, dos en ébène),
  animation à l’arrivée d’une tuile piochée.

- **Aide de l’IA (parties entre amis)** : chaque joueur peut cliquer sur « Demander l’aide de l’IA ».
  Il voit alors sa **chance de gagner la manche**, recalculée à chaque coup (aussi pendant le tour de
  l’adversaire), et le coup conseillé, surligné dans sa main. Chacun active ou coupe sa propre aide.
  Le serveur n’utilise que ce que le joueur sait : il tire des mains adverses possibles, joue chacune
  jusqu’au bout avec l’agent glouton (Monte-Carlo, 150 tirages) et compte les manches gagnées
  (`domino/aide.js`).

  ## Organisation du code

```
main.js            ligne de commande (puzzle, elagage, duel)
serveur.js         serveur HTTP (fichiers statiques) + WebSocket (salles, IA)
domino/            moteur : regles, puzzle, heuristiques, recherche, adversaire, partie, tournoi, alea, aide
tests/             tests node:test
frontend/
  index.html       structure de la page et dégradés SVG
  css/             base, accueil, scores, table, journal, overlay, responsive
  js/              main (démarrage), reseau (WebSocket), etat (état partagé), lobby (accueil),
                   rendu (orchestration), scores, table, overlay, tuiles (SVG), evenements (clics), utils
```


## Résultats

Chaîne de 10 tuiles, 30 mains aléatoires solvables (`node main.js puzzle --n 10 --essais 30`) :

| Algorithme | Coût moyen | Nœuds développés |
|---|---|---|
| BFS | 325,0 | 711 |
| DFS | 325,0 | 13 |
| DFS + élagage | 325,0 | 10 |
| UCS | **199,7** | 403 |
| Gloutonne | 219,7 | 10 |
| A* (h relaxée) | **199,7** | 44 |
| A* (h + impasses) | **199,7** | 34 |

Alpha-bêta contre minimax (profondeur 8, 10 positions) : mêmes valeurs, 354 nœuds contre
1324 en moyenne, soit 73 % en moins.

Duels avec pioche (300 parties, places alternées, intervalle de Wilson à 95 %,
`node main.js duel --parties 300 --profondeur 6 --mondes 6`) :

| A | B | Victoires de A | IC95 % |
|---|---|---|---|
| glouton | aléatoire | 0,490 | [0,434 ; 0,546] |
| alpha-bêta | aléatoire | 0,652 | [0,596 ; 0,703] |
| alpha-bêta | glouton | 0,687 | [0,632 ; 0,737] |

## Analyse

- **DFS et BFS** trouvent une chaîne valide, mais pas la moins chère : tout état but est à la
  même profondeur, donc rien ne les guide vers un bon coût. DFS est très rapide car il trouve
  une solution presque sans retour arrière.
- **UCS et A*** sont optimaux (même coût, vérifié par les tests). A* développe environ
  9 fois moins de nœuds que UCS grâce à l'heuristique ; la détection d'impasses gagne encore
  un peu.
- **La gloutonne** est presque aussi rapide que DFS et meilleure qu'elle, mais pas optimale.
- **Alpha-bêta** donne exactement la valeur de minimax en visitant beaucoup moins de nœuds
  (les coups sont triés par points décroissants pour provoquer plus de coupures).
- **Au jeu complet**, alpha-bêta bat nettement le hasard et le glouton (environ 69 % contre le
  glouton). Le glouton, lui, n'est pas distinguable du hasard : poser la tuile la plus lourde
  ne suffit pas, il faut anticiper les passes de l'adversaire.

## Limites

- Les parties en ligne ne gèrent pas la reconnexion : si un joueur quitte, la salle est perdue.
- L’IA ne modélise pas la pioche dans sa recherche (elle prend la première tuile du monde tiré)
  et pioche au hasard dans la vraie partie.
- L’évaluation est écrite à la main, sans apprentissage.
- Le tirage de mondes ne pondère pas les mains selon le comportement de l’adversaire (seulement
  les valeurs sur lesquelles il a dû piocher ou passer).
- La chance de gagner de l’aide est une estimation : les parties simulées sont jouées au glouton, qui
  joue moins bien qu’un humain, et 150 tirages donnent une précision d’environ ± 4 points.