# Calculette Faustus

Petite barre flottante pour préparer un ordre au Currency Exchange (Faustus) : quantité × prix unitaire = total, dans la devise choisie.

![Calculette en chaos](calculette/calculette-chaos.png)

## Utilisation

- Ajouter le widget depuis le menu des widgets (bouton `…`, entrée « Calculette Faustus »).
- Raccourci : bouton « edit » du widget, puis « Ouvrir la calculette ». Le raccourci affiche la barre, active l'overlay et place le curseur dans la quantité. Échap rend la main au jeu ; la barre reste visible pour recopier le total.
- Le bouton de devise bascule entre chaos et divine.
- Un clic sur le total (ou Entrée dans un champ) copie le total dans le presse-papiers, en chiffres seuls, prêt à coller chez Faustus.
- Le chevron replie la barre sur la devise et le total ; la croix la ferme.

![Barre repliée](calculette/calculette-repliee.png)

## Règles de calcul

- Virgule ou point décimal : `0,4` et `0.4` valent 0,4. Une seule virgule est toujours lue comme décimale (`9,250` vaut 9,25).
- Séparateurs de milliers acceptés : espaces, `1,000,000`, `9,250.5`, `9.250,5`.
- Faustus n'échange que des unités entières : le total copié est arrondi au supérieur (37 × 0,4 divine = 14,8, copié 15). Le total exact reste dans l'infobulle.

![Prix décimal en divine](calculette/calculette-divine.png)

## Règles de GGG

Aucune touche n'est envoyée au jeu et rien n'est lu dans sa mémoire : un raccourci ouvre la barre, la saisie et le collage restent manuels.

## Tests

`cd renderer && npm test`
