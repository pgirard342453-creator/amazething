# A Maze Thing

[Jouer en ligne](https://a-maze-thing.nicetoucan32.chatgpt.site/) · [Notes de la v0.16](notes-de-version-0.16.md) · [Code source](v0.16/)

Explorez huit mondes en solo ou affrontez un ami. En duel, chacun construit un labyrinthe secret pour son adversaire. Le premier à trouver la sortie du labyrinthe adverse remporte le duel.

## Jouer à la v0.16

- **Aventure solo** ouvre la carte des 50 niveaux des Échos de la crypte. Choisissez **Aventure 1–20** ou **Défis 21–50** pour explorer les huit mondes et réunir 150 étoiles. Le niveau 21 est accessible immédiatement. Utilisez **E** pour créer un écho et la **barre d’espace** pour attendre lorsque ces actions sont disponibles. Sur téléphone, glissez sur le plateau ou utilisez les boutons. Retrouvez votre niveau en cours depuis la carte.
- **Hot Seat** permet de se passer un même appareil. Pour jouer hors ligne, [téléchargez le fichier HTML](https://raw.githubusercontent.com/pgirard342453-creator/amazething/main/labyrinthe-duel-v0-16.html) et ouvrez-le dans un navigateur. Les illustrations, la musique, les polices et la campagne solo sont intégrées.
- **Créer une partie en ligne** permet de choisir les règles et d’envoyer un code, un lien ou un QR code. L’invité peut aussi saisir le code dans **Rejoindre une partie**. Dès que l’invité rejoint la partie, les deux joueurs ont 24 h pour construire leurs labyrinthes, puis 48 h par tour.
- **Connexion** ouvre la connexion ChatGPT, qui propose Google et Apple. Les progrès en solo, les parties Hot Seat et les duels en ligne sont associées au compte. Pour ajouter des parties existantes, ouvrez **Mon compte** sur le navigateur d’origine puis choisissez **Importer**.
- **Reprendre une partie** retrouve les sauvegardes du compte sur un deuxième appareil. Sans compte, vous pouvez jouer immédiatement et reprendre vos parties sur le même navigateur.

En ligne, choisissez **Adversaire** pour voir la position de votre rival dans le labyrinthe que vous avez construit. Revenez sur **Mon parcours** pour jouer. Dans les réglages, touchez le **i** à côté de **Monstres mobiles** pour comparer les deux comportements.

Utilisez la croix directionnelle ou les flèches du clavier. En ligne, la main passe automatiquement après chaque tentative. En Hot Seat, confirmez le résultat avec le bouton, la touche Entrée ou la barre d’espace.

## Développement

Le dossier [v0.16](v0.16/) contient le client, le serveur, le schéma SQLite et les tests. Depuis ce dossier, avec Node.js 24 et npm, exécutez les commandes suivantes.

```sh
npm ci
npm test
npm run dev
```

Le serveur local utilise SQLite et écoute sur http://127.0.0.1:5173. Pour simuler deux téléphones, ouvrez le jeu dans deux profils de navigateur différents. Les tests produisent également le fichier autonome dans `.local/`. Ses boutons de jeu en ligne ouvrent le site public.

La connexion du site public est gérée par ChatGPT Sites. Le serveur local permet le jeu en invité et ignore les en-têtes d’identité envoyés par le navigateur. Les tests simulent des identités distinctes au niveau du Worker. Pour un autre hébergement, configurez une passerelle d’authentification fiable qui retire tout en-tête d’identité fourni par le client avant de transmettre une identité vérifiée au Worker.

Le déploiement utilise un Worker et une base D1 liée sous le nom `DB`. La commande `npm run build` produit le module dans `dist/server/index.js`. Les migrations se trouvent dans `drizzle/`. Le serveur vérifie les plans, les coups et les échéances. Il ne communique les deux plans complets qu’à la fin du duel.

## Versions

| Fichier | Version | Description |
| --- | --- | --- |
| [labyrinthe-duel-v0-16.html](labyrinthe-duel-v0-16.html) | 0.16 | 30 défis supplémentaires dans les huit mondes · [Notes de version](notes-de-version-0.16.md) |
| [labyrinthe-duel-v0-15.html](labyrinthe-duel-v0-15.html) | 0.15 | Les Échos de la crypte · 20 niveaux solo · [Notes de version](notes-de-version-0.15.md) |
| [labyrinthe-duel-v0-14.html](labyrinthe-duel-v0-14.html) | 0.14 | Sauvegardes entre appareils, import et mode invité · [Notes de version](notes-de-version-0.14.md) |
| [labyrinthe-duel-v0-13.html](labyrinthe-duel-v0-13.html) | 0.13 | Construction en 24 h, suivi du duel et aide sur les monstres · [Notes de version](notes-de-version-0.13.md) |
| [labyrinthe-duel-v0-12.html](labyrinthe-duel-v0-12.html) | 0.12 | Duels en ligne et sauvegardes · [Notes de version](notes-de-version-0.12.md) |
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

Les [notes de la v0.16](notes-de-version-0.16.md), les [notes de la v0.15](notes-de-version-0.15.md), les [notes de la v0.14](notes-de-version-0.14.md), les [notes de la v0.13](notes-de-version-0.13.md), les [notes de la v0.12](notes-de-version-0.12.md) et les [notes de la v0.11](notes-de-version-0.11.md) sont aussi disponibles dans la page « Versions » du projet Notion.
