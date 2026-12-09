// État partagé de l'interface (un seul objet).
//   S    : dernière vue envoyée par le serveur (null tant qu'on n'est pas connecté)
//   sel  : clé "a-b" de la tuile sélectionnée quand elle peut se poser des deux côtés
//   vus  : clés des tuiles déjà affichées en main (sert à animer les nouvelles)

export const etat = {
    S: null,
    sel: null,
    vus: new Set(),
};