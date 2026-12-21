// Table de jeu 
import { etat } from "./etat.js";
import { dos, tuile } from "./tuiles.js";
import { $, esc } from "./utils.js";
import { disposer } from "./serpent.js";

/** Adapte la taille des tuiles (variable CSS --u) à la largeur disponible ; renvoie --u en pixels. */
function ajusterTaille() {
    const W = $("chain").clientWidth || $("jeu").clientWidth;
    $("jeu")
        .querySelector(".feutre")
        .style.setProperty("--u", Math.max(20, Math.min(40, Math.floor((W - 30) / 17))) + "px");
    const u = Math.max(20, Math.min(40, Math.floor((W - 30) / 17)));
    $("jeu").querySelector(".feutre").style.setProperty("--u", u + "px");
    return u;
}

function rendreAdversaire(S, adv) {
    $("opp").innerHTML =
        `<b>${esc(S.noms[adv])}</b>` +
        Array.from({ length: S.nb_adv }, () => dos(true)).join("") +
        (S.adv_connecte ? "" : " (déconnecté)");
}

/** Chaîne en serpent : elle tourne au bord de la table au lieu d'être coupée à la ligne. */
function rendreChaine(S, u) {
    $("bouts").textContent = S.bouts
        ? `Bouts : ${S.bouts[0]} à gauche, ${S.bouts[1]} à droite`
        : "Table vide : le plus gros double ouvre";
    const cols = Math.floor(($("chain").clientWidth - 16) / u);
    const { items, largeur, hauteur } = disposer(S.chaine, S.centre, cols);
    const tuiles = items.map((t) => tuile(t.a, t.b, t.vertical, `left:${t.x * u}px;top:${t.y * u}px`)).join("");
    $("chain").innerHTML = `<div class="serpent" style="width:${largeur * u}px;height:${hauteur * u}px">${tuiles}</div>`;
}

/** Main du joueur : les tuiles jouables se soulèvent, les nouvelles arrivent en animation. */
function rendreMain(S, cp, moiTour) {
    const k = (t) => t.join("-"),
        nouv = new Set(S.main.map(k)),
        conseil = moiTour && S.aide && S.aide.conseil && S.aide.conseil.t == "J" ? k(S.aide.conseil.tuile) : null;
    $("hand").innerHTML = S.main
        .map((t) => {
            const c = k(t),
                ok = moiTour && cp[c];
            return `<button data-k="${c}" class="${ok ? "ok" : ""}${etat.sel == c ? " sel" : ""}${etat.sel == c ? " sel" : ""}${conseil == c ? " conseil" : ""}${etat.vus.size && !etat.vus.has(c) ? " new" : ""}"${ok ? "" : " disabled"} aria-label="tuile ${t[0]}-${t[1]}">${tuile(t[0], t[1], true)}</button>`;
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
                    `<button class="primary${S.aide && S.aide.conseil && S.aide.conseil.cote == s ? " conseil" : ""}" data-s="${s}">Poser à ${s == "G" ? "gauche (" + S.bouts[0] + ")" : "droite (" + S.bouts[1] + ")"}</button>`,
            )
            .join("");
    } else if (moiTour && S.doit_passer) b = `<button class="primary" data-p="1">Passer mon tour</button>`;
    $("acts").innerHTML = b;
}

/** Aide de l'IA (parties entre amis) : bouton, chance de gagner la manche et conseil. */
function rendreAide(S, moiTour) {
    const z = $("aide");
    z.hidden = !S.aide_dispo || S.phase != "jeu";
    if (z.hidden) return;
    if (!S.aide_active || !S.aide) {
        z.innerHTML = `<button data-aide="1">Demander l’aide de l’IA</button>`;
        return;
    }
    const pct = Math.round(S.aide.chance * 100),
        c = S.aide.conseil;
    const conseil =
        !moiTour || !c
            ? ""
            : c.t == "J"
                ? `Conseil : posez le ${c.tuile[0]}|${c.tuile[1]}${c.cote ? " à " + (c.cote == "G" ? "gauche" : "droite") : ""}.`
                : c.t == "P"
                    ? "Conseil : piochez."
                    : "Conseil : passez votre tour.";
    z.innerHTML =
        `<b>Aide de l’IA</b><span>Chance de gagner la manche : ${pct} %</span>` +
        `<div class="chance"><i style="width:${pct}%"></i></div>` +
        (conseil ? `<span>${conseil}</span>` : "") +
        `<button data-aide="0">Masquer l’aide</button>`;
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
    const u = ajusterTaille();
    rendreAdversaire(S, adv);
    rendreChaine(S, u);
    const cp = S.coups || {},
        moiTour = S.phase == "jeu" && S.tour == moi;
    rendreMain(S, cp, moiTour);
    rendrePioche(S, moiTour);
    rendreMessage(S, adv, moiTour);
    rendreActions(S, cp, moiTour);
    rendreAide(S, moiTour);
    rendreJournal(S);
}