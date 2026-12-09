// Tableau des scores
import { etat } from "./etat.js";
import { $, esc } from "./utils.js";

export function rendreScores() {
    const { S } = etat;
    const moi = S.moi,
        adv = 1 - moi;
    $("sc").innerHTML =
        [moi, adv]
            .map(
                (j) =>
                    `<div class="pl${S.phase == "jeu" && S.tour === j ? " actif" : ""}"><b>${esc(S.noms[j])}</b><span class="n">${S.scores[j]}</span><i style="width:${Math.min(100, (S.scores[j] / S.cible) * 100)}%"></i></div>`,
            )
            .join("") + `<div class="man">Manche ${S.manche}<br>Premier à ${S.cible}</div>`;
}