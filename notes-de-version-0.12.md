# A Maze Thing v0.12 — Duels en ligne

21 décembre 2026

[Jouer à A Maze Thing](https://a-maze-thing.nicetoucan32.chatgpt.site/)

## À deux, sur un ou deux écrans

Le mode **Hot Seat** conserve les règles du jeu sur un seul appareil, désormais avec sauvegarde locale. Le nouveau mode en ligne permet à chacun de jouer sur son téléphone, sans créer de compte.

## Inviter un adversaire

1. Choisissez **Créer une partie en ligne**. Indiquez votre pseudo, la taille du plateau, les murs, les monstres et les trappes.
2. Partagez le code à six caractères, le lien ou le QR code. Une invitation en attente reste valable 24 h.
3. L’autre joueur choisit **Rejoindre une partie**, saisit son pseudo et le code. Le lien et le QR code préremplissent le code.

## Construire et jouer

- Dès que le deuxième joueur rejoint la partie, chacun dispose de 10 minutes pour construire sa grille en secret. Vous pouvez retirer votre validation et modifier le plan tant que l’autre joueur n’a pas validé. Si les deux plans ne sont pas prêts à temps, le duel est annulé.
- Le premier joueur est tiré au sort. Chaque tentative passe la main, y compris une collision. Pendant le tour adverse, votre carte reste visible et les commandes sont désactivées.
- Chaque joueur a 48 h pour jouer son coup. Au-delà, son adversaire gagne. Si le jeu reste ouvert au premier plan, un message et un son signalent le retour de votre tour. Le son respecte le bouton de volume.
- Le bilan donne accès aux deux plans complets, aux statistiques et aux demandes de revanche, avec les mêmes grilles ou de nouvelles. Vous pouvez aussi revenir à l’accueil.

## Reprendre un duel

**Reprendre une partie** affiche les sauvegardes de cet appareil. Plusieurs duels peuvent se dérouler en parallèle. Le serveur synchronise les parties en ligne et chaque appareil conserve sa progression. Les parties expirent après 30 jours d’inactivité.

Utilisez le même navigateur et évitez la navigation privée. Effacer les données du navigateur supprime la clé de reprise. Le code d’invitation seul ne permet pas de récupérer une place déjà attribuée.

Le fichier `labyrinthe-duel-v0-12.html` permet de jouer en Hot Seat hors ligne. Ses boutons multijoueurs ouvrent le site et nécessitent une connexion Internet.
