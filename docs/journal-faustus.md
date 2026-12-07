# Journal Faustus

Widget qui garde la trace de tes échanges au Currency Exchange (Faustus) : objet, quantité, prix unitaire, devise, sens (achat ou vente), total et date. Il permet de retrouver un échange passé.

![Liste des échanges](journal-faustus/journal-liste.png)

## Utilisation

- Ajouter le widget depuis le menu des widgets (bouton `…`, entrée « Journal Faustus »).
- Raccourci : bouton « edit » du widget, puis « Ouvrir le journal Faustus ». Le raccourci affiche le widget et active l'overlay ; la croix le ferme.
- Formulaire : objet (texte libre), quantité, prix unitaire, devise (clic sur l'icône pour passer de chaos à divine), sens (clic sur « Achat » ou « Vente »), puis « Enregistrer ».
- Le total est quantité × prix, arrondi au supérieur : Faustus n'échange que des unités entières (37 × 0,4 = 14,8, enregistré 15). L'aperçu du formulaire montre ce total avant l'enregistrement.
- La liste montre les échanges du plus récent au plus ancien, avec date et heure. La corbeille supprime une ligne.
- La recherche filtre par objet, sans tenir compte de la casse. Les totaux affichés (achats et ventes, séparés pour chaos et divine) portent sur la liste filtrée.

![Filtre sur « orb of »](journal-faustus/journal-filtre.png)

## Stockage

Les échanges sont dans le `localStorage` du navigateur de l'overlay (clé `apt-journal-faustus`), pas dans `config.json`. Au plus 1000 échanges : au-delà, les plus anciens sont supprimés.

## Règles de GGG

Aucune touche n'est envoyée au jeu et rien n'est lu dans sa mémoire : un raccourci ouvre le widget, la saisie reste manuelle, une touche déclenche une seule action.

## Tests

`cd renderer && npm test`
