// Fenêtre par-dessus la table : salle d'attente, fin de manche et fin de partie
import { etat } from "./etat.js";
import { envoyer } from "./reseau.js";
import { tuile } from "./tuiles.js";
import { $, esc, toast } from "./utils.js";

export function rendreOverlay() {
    const { S } = etat;
    const o = $("ov"),
        c = $("ovc");
    let h = "";
    const lien = `${location.origin}${location.pathname}?salle=${S.code}`;
    if (S.phase == "attente")
        h = `<h2>Salle ${S.code}</h2><p>Envoyez ce lien à votre ami, il rejoindra automatiquement la partie.</p><input readonly value="${lien}" size="34" aria-label="Lien de la salle"><button class="primary" id="copier">Copier le lien</button>`;
    else if (S.resultat) {
        const r = S.resultat,
            g = r.gagnant,
            nm = g < 0 ? "" : g == S.moi ? "Vous" : S.noms[g];
        const rev = `<div class="rev">${r.mains[1 - S.moi].map((t) => tuile(t[0], t[1], true)).join("")}</div>`;
        const fin = S.phase == "fin_match",
            v = r.vainqueur;
        h = fin
            ? `<h2>${v < 0 ? "Égalité" : v == S.moi ? "Vous gagnez la partie" : esc(S.noms[v]) + " gagne la partie"}</h2><p>Score final : ${esc(S.noms[S.moi])} ${S.scores[S.moi]}, ${esc(S.noms[1 - S.moi])} ${S.scores[1 - S.moi]}. Objectif de ${S.cible} points atteint.</p>`
            : `<h2>${g < 0 ? "Manche nulle" : nm + (g == S.moi ? " gagnez" : " gagne") + " la manche"}</h2><p>${g < 0 ? "Partie bloquée à égalité." : `${r.bloquee ? "Partie bloquée : écart de" : "Main vidée :"} ${r.points} point${r.points > 1 ? "s" : ""} pour ${g == S.moi ? "vous" : esc(S.noms[g])}.`}</p>`;
        h += `<p>Main de ${esc(S.noms[1 - S.moi])} :</p>${rev}<button class="primary" id="suite"${S.pret ? " disabled" : ""}>${S.pret ? "En attente de l’adversaire…" : fin ? "Revanche" : "Manche suivante"}</button>`;
        if (fin) h += `<button id="quit">Quitter</button>`;
    }
    o.hidden = !h;
    c.innerHTML = h;
    if ($("copier"))
        $("copier").onclick = () => {
            navigator.clipboard && navigator.clipboard.writeText(lien);
            toast("Lien copié");
        };
    if ($("suite")) $("suite").onclick = () => envoyer({ t: S.phase == "fin_match" ? "revanche" : "suivante" });
    if ($("quit")) $("quit").onclick = () => (location.href = location.pathname);
}