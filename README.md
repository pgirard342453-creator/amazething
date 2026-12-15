# A Maze Thing (Labyrinthe Duel)

Deux joueurs se partagent un écran. Chacun construit un labyrinthe en secret pour l’autre. Le premier à trouver la sortie du labyrinthe adverse remporte le duel.

## Jouer à la v0.11 — La Crypte des braises

[Télécharger le jeu en HTML](https://raw.githubusercontent.com/pgirard342453-creator/amazething/main/labyrinthe-duel-v0-11.html) et ouvrir le fichier dans un navigateur. Si le navigateur affiche le code, enregistrer la page avec l’extension .html. Les images, les polices et la musique sont intégrées au fichier. Le jeu fonctionne hors ligne.

Utiliser la croix directionnelle ou les flèches du clavier pour se déplacer. Pour confirmer un tour, appuyer sur Entrée ou sur la barre d’espace.

## Versions

| Fichier | Version | Description |
| --- | --- | --- |
| [labyrinthe-duel-v0-11.html](labyrinthe-duel-v0-11.html) | 0.11 | La Crypte des braises · [Notes de version](notes-de-version-0.11.md) |
| [labyrinthe-duel-v0-10.html](labyrinthe-duel-v0-10.html) | 0.10 | Monstres en mouvement |
| Bibliothèque Maze.io | 0.9, 0.8, POC | Versions précédentes conservées dans la bibliothèque Mistral |

### v0.11 — La Crypte des braises (15/12/2026)

- Refonte en pixel art du plateau, des explorateurs et des écrans de jeu.
- Animations de déplacement, de collision et de téléportation.
- Zoom sur les grandes grilles et accès à la légende et au journal à la demande.

### v0.10 — Monstres en mouvement (14/12/2026)

- Nouvelle option « Monstre en mouvement » dans la configuration (activable si au moins un monstre, grisée à 0 monstre, infobulle « ⓘ »).
- Monstres visibles en permanence sur la carte de l'explorateur, avec animation de glissement.
- À chaque déplacement effectif du joueur (avancer, téléportation par trappe, être mangé), chaque monstre se déplace d'une case aléatoirement, dans l'ordre de pose ; murs, bordure, départ, arrivée et case d'un autre monstre interdits.
- Trappes : téléportation des monstres sans re-téléportation en chaîne.
- Joueur mangé → retour au départ, tour terminé, les autres monstres finissent leur mouvement ; arrivée atteinte → fin immédiate de la partie.
- Validation stricte des labyrinthes conservée (calculée avec monstres statiques).

### v0.9 — Correctif audio (08/12/2026)

- La bande-son démarre par défaut au chargement (reprise au premier geste si l'autoplay est bloqué) ; le bouton haut-parleur est un simple coupe/restore du son.

## Notes de version

Les [notes de la v0.11](notes-de-version-0.11.md) sont aussi disponibles dans la page « Versions » du projet Notion.
