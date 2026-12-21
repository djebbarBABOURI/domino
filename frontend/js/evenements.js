// Interactions du joueur pendant la partie : poser une tuile, piocher, passer, redimensionner.
import { etat } from "./etat.js";
import { envoyer } from "./reseau.js";
import { rendre } from "./rendu.js";
import { $ } from "./utils.js";

const jouerTuile = (cle, cote) => envoyer({ t: "jouer", tuile: cle.split("-").map(Number), cote });

export function initEvenements() {
    // clic sur une tuile de la main : pose directe, ou sélection si deux côtés sont possibles
    $("hand").onclick = (e) => {
        const b = e.target.closest("button[data-k]");
        if (!b || b.disabled) return;
        const c = etat.S.coups[b.dataset.k];
        if (c.length == 1) jouerTuile(b.dataset.k, c[0]);
        else {
            etat.sel = b.dataset.k;
            rendre();
        }
    };
    // boutons « Poser à gauche / droite » et « Passer mon tour »
    $("acts").onclick = (e) => {
        const b = e.target.closest("button");
        if (!b) return;
        if (b.dataset.s) jouerTuile(etat.sel, b.dataset.s);
        else if (b.dataset.p) envoyer({ t: "passer" });
    };
    // clic sur une tuile retournée de la pioche
    $("pioche").onclick = (e) => {
        const b = e.target.closest("button[data-i]");
        if (b && !b.disabled) envoyer({ t: "piocher", i: +b.dataset.i });
    };
    // aide de l'IA : afficher ou masquer la chance de gagner et le conseil
    $("aide").onclick = (e) => {
        const b = e.target.closest("button[data-aide]");
        if (b) envoyer({ t: "aide", actif: b.dataset.aide == "1" });
    };
    addEventListener("resize", () => etat.S && etat.S.phase != "attente" && rendre());
}