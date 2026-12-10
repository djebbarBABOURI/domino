// Point d'entrée du frontend : relie le réseau, le rendu et les interactions.
import { initEvenements } from "./evenements.js";
import { initLobby } from "./lobby.js";
import { surEtat } from "./reseau.js";
import { rendre } from "./rendu.js";

surEtat(rendre);
initLobby();
initEvenements();