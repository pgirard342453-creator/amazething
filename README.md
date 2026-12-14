# A Maze Thing (Labyrinthe Duel)

Jeu de duel de labyrinthes à 2 joueurs en hotseat, en un seul fichier HTML autonome (vanilla JS, aucune dépendance, musique de fond intégrée).

## Jouer

Ouvrir `labyrinthe-duel-v0-10.html` dans un navigateur (double-clic suffit).

## Version actuelle : 0.10

| Fichier | Version | Description |
| --- | --- | --- |
| `labyrinthe-duel-v0-10.html` | 0.10 | Dernière version : option « Monstre en mouvement » |
| Bibliothèque Maze.io | 0.9, 0.8, POC | Versions précédentes conservées dans la bibliothèque Mistral |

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

Les notes de version détaillées sont disponibles dans le workspace Notion du projet (page « Versions ») et dans la Bibliothèque Maze.io.
