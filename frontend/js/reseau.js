// Connexion WebSocket avec le serveur : envoi des commandes, réception des vues.
import { etat } from "./etat.js";
import { toast } from "./utils.js";

const URL_WS =
    new URLSearchParams(location.search).get("ws") ||
    (location.port == "8000"
        ? `ws://${location.hostname}:8765` // en local : node serveur.js
        : `${location.protocol == "https:" ? "wss" : "ws"}://${location.host}/api/ws`); // Vercel
let ws;
let apresEtat = () => { };

/** Enregistre la fonction appelée à chaque nouvelle vue reçue */
export const surEtat = (f) => (apresEtat = f);

export const envoyer = (o) => ws && ws.readyState == 1 && ws.send(JSON.stringify(o));

/** Ouvre la connexion et envoie `premier` (créer ou rejoindre une salle) dès qu'elle est prête */
export function connecter(premier) {
    ws = new WebSocket(URL_WS);
    ws.onopen = () => envoyer(premier);
    ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data);
        if (m.t == "etat") {
            etat.S = m;
            etat.sel = null;
            apresEtat();
        } else if (m.t == "erreur") toast(m.msg);
    };
    ws.onerror = () => toast("Serveur injoignable : lancez node serveur.js");
    ws.onclose = () => {
        if (etat.S) toast("Connexion perdue");
    };
}