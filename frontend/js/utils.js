// utilitaires partagés

export const $ = (id) => document.getElementById(id);

export const esc = (s) =>
    String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

let minuterie;

/** Affiche un message en bas de l'écran pendant 3,2 secondes. */
export function toast(t) {
    const e = $("toast");
    e.textContent = t;
    e.hidden = false;
    clearTimeout(minuterie);
    minuterie = setTimeout(() => (e.hidden = true), 3200);
}