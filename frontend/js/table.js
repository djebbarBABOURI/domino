// Table de jeu 
import { etat } from "./etat.js";
import { dos, tuile } from "./tuiles.js";
import { $, esc } from "./utils.js";

/** Adapte la taille des tuiles */
function ajusterTaille() {
    const W = $("chain").clientWidth || $("jeu").clientWidth;
    $("jeu")
        .querySelector(".feutre")
        .style.setProperty("--u", Math.max(20, Math.min(40, Math.floor((W - 30) / 17))) + "px");
}

function rendreAdversaire(S, adv) {
    $("opp").innerHTML =
        `<b>${esc(S.noms[adv])}</b>` +
        Array.from({ length: S.nb_adv }, () => dos(true)).join("") +
        (S.adv_connecte ? "" : " (déconnecté)");
}

function rendreChaine(S) {
    $("bouts").textContent = S.bouts
        ? `Bouts : ${S.bouts[0]} à gauche, ${S.bouts[1]} à droite`
        : "Table vide : le plus gros double ouvre";
    $("chain").innerHTML = S.chaine.map((t) => tuile(t[0], t[1], t[0] == t[1])).join("");
}

/** Main du joueur : les tuiles jouables se soulèvent, les nouvelles arrivent en animation. */
function rendreMain(S, cp, moiTour) {
    const k = (t) => t.join("-"),
        nouv = new Set(S.main.map(k));
    $("hand").innerHTML = S.main
        .map((t) => {
            const c = k(t),
                ok = moiTour && cp[c];
            return `<button data-k="${c}" class="${ok ? "ok" : ""}${etat.sel == c ? " sel" : ""}${etat.vus.size && !etat.vus.has(c) ? " new" : ""}"${ok ? "" : " disabled"} aria-label="tuile ${t[0]}-${t[1]}">${tuile(t[0], t[1], true)}</button>`;
        })
        .join("");
    etat.vus = nouv;
}

/** Pioche : tuiles retournées, cliquables quand on doit piocher. */
function rendrePioche(S, moiTour) {
    const piocher = moiTour && S.doit_piocher;
    $("pioche").innerHTML = S.stock_ids
        .map((id, i) => {
            const r = ((id * 83) % 41) - 20,
                x = (id % 4) * 25 + ((id * 37) % 9),
                y = ((id / 4) | 0) * 22 + ((id * 53) % 7);
            return `<button class="os${piocher ? " pick" : ""}" data-i="${i}" ${piocher ? "" : "disabled"} style="left:${x}%;top:${y}%;transform:rotate(${r}deg)" aria-label="pioche, tuile ${i + 1}">${dos(true)}</button>`;
        })
        .join("");
    $("info").textContent = `Pioche : ${S.stock_ids.length} tuile${S.stock_ids.length > 1 ? "s" : ""}`;
}

function rendreMessage(S, adv, moiTour) {
    $("msg").textContent =
        S.phase != "jeu"
            ? ""
            : !S.adv_connecte
                ? "Votre adversaire s’est déconnecté."
                : moiTour
                    ? S.doit_piocher
                        ? "Aucun coup possible : choisissez une tuile dans la pioche."
                        : S.doit_passer
                            ? "Pioche vide et aucun coup : vous passez."
                            : "À vous de jouer."
                    : `${S.noms[adv]} ${S.mode == "ia" ? "réfléchit" : "joue"}…`;
}

/** Boutons sous la chaîne : choix du côté de pose, ou « Passer mon tour ». */
function rendreActions(S, cp, moiTour) {
    let b = "";
    if (etat.sel) {
        const c = cp[etat.sel];
        b = c
            .map(
                (s) =>
                    `<button class="primary" data-s="${s}">Poser à ${s == "G" ? "gauche (" + S.bouts[0] + ")" : "droite (" + S.bouts[1] + ")"}</button>`,
            )
            .join("");
    } else if (moiTour && S.doit_passer) b = `<button class="primary" data-p="1">Passer mon tour</button>`;
    $("acts").innerHTML = b;
}

function rendreJournal(S) {
    $("log").innerHTML = S.journal
        .slice()
        .reverse()
        .map((s) => `<li>${esc(s)}</li>`)
        .join("");
}

/** Dessine toute la table (appelé dès que la partie a commencé). */
export function rendreTable() {
    const { S } = etat;
    const moi = S.moi,
        adv = 1 - moi;
    ajusterTaille();
    rendreAdversaire(S, adv);
    rendreChaine(S);
    const cp = S.coups || {},
        moiTour = S.phase == "jeu" && S.tour == moi;
    rendreMain(S, cp, moiTour);
    rendrePioche(S, moiTour);
    rendreMessage(S, adv, moiTour);
    rendreActions(S, cp, moiTour);
    rendreJournal(S);
}