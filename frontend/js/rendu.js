// Rendu complet de l'interface à partir de la dernière vue reçue (etat.S).
import { rendreOverlay } from "./overlay.js";
import { rendreScores } from "./scores.js";
import { rendreTable } from "./table.js";
import { etat } from "./etat.js";
import { $ } from "./utils.js";

export function rendre() {
    const { S } = etat;
    $("lobby").hidden = true;
    $("jeu").hidden = false;
    rendreScores();
    if (S.phase != "attente") rendreTable();
    rendreOverlay();
}