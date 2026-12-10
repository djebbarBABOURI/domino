// Écran d'accueil : choix du nom, partie contre l'IA, création / jonction de salle.
import { connecter } from "./reseau.js";
import { $, toast } from "./utils.js";

const nom = () => $("nom").value.trim() || "Joueur";

export function initLobby() {
    $("b-ia").onclick = () => connecter({ t: "creer", mode: "ia", niveau: $("niv").value, nom: nom() });
    $("b-creer").onclick = () => connecter({ t: "creer", mode: "ami", nom: nom() });
    $("b-join").onclick = () =>
        $("code").value.length == 4
            ? connecter({ t: "rejoindre", code: $("code").value, nom: nom() })
            : toast("Le code a 4 lettres.");
    // lien d'invitation : ?salle=ABCD pré-remplit le code
    const q = new URLSearchParams(location.search).get("salle");
    if (q) {
        $("code").value = q.toUpperCase().slice(0, 4);
        $("nom").focus();
    }
}