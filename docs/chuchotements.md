# Chuchotements de commerce

Historique des demandes d'achat reçues en jeu : qui veut quoi, à quel prix, et où se trouve l'objet dans l'onglet de réserve.

![Liste des chuchotements, une ligne épinglée en haut](chuchotements/chuchotements-liste.png)

## Utilisation

- Ajouter le widget depuis le menu des widgets (bouton `…`, entrée « Chuchotements de commerce »).
- Raccourci : bouton « edit » du widget, puis « Ouvrir les chuchotements ». Le raccourci affiche la liste et active l'overlay. Échap rend la main au jeu.
- Chaque ligne donne l'heure (celle du journal du jeu ; la date s'ajoute si ce n'est pas aujourd'hui), l'acheteur, l'objet (avec la quantité pour un achat en lot), le prix, l'onglet et la position (colonne, ligne). Les plus récentes sont en haut.
- L'épingle garde une ligne en haut de la liste : elle n'est jamais purgée. La corbeille supprime une ligne. « Vider » supprime toutes les lignes non épinglées.

![Après « Vider » : seule la ligne épinglée reste](chuchotements/chuchotements-vidage.png)

## Source et stockage

- Le jeu écrit chaque chuchotement dans son journal `Client.txt` ; APT le lit déjà pour reconnaître les demandes d'achat. Le widget ne lit rien d'autre.
- Sous macOS, la détection du journal cherche aussi dans les bouteilles CrossOver (`~/Library/Application Support/CrossOver/Bottles/*`, emplacements GGG et Steam). Si plusieurs bouteilles ou installations le contiennent, APT ne devine pas : renseigner le chemin dans les réglages.
- L'historique vit dans le `localStorage` du navigateur de l'overlay, pas dans `config.json`. Au plus 200 lignes non épinglées ; les épinglées ne comptent pas dans ce plafond.
- Seules les demandes d'achat reconnues par APT (formats `listed for` et `I'd like to buy ... for my ...`) sont listées. Les captures ci-dessus viennent de lignes réelles du journal, acheteurs renommés ; la ligne de 16:50:12 est un exemple écrit à la main.

## Règles de GGG

Aucune touche n'est envoyée au jeu et rien n'est lu dans sa mémoire : un raccourci ouvre la liste, une touche = une action. Aucune réponse automatique à l'acheteur.

## Tests

`cd renderer && npm test`
