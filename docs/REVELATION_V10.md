# Mode de révélation des vœux

Le mode de révélation permet de découvrir les souhaits accrochés sur un sapin, un à la fois, dans une présentation immersive.

## Accès

1. Ouvrir la rubrique **Mes vœux**.
2. Cliquer sur **Révéler les vœux**.
3. La scène 3D met en évidence la décoration correspondant au message affiché.

## Commandes

- **Précédent / Suivant** : parcourir les souhaits manuellement.
- **Lecture automatique** : passer au souhait suivant toutes les 6,5 secondes.
- **Mettre en pause** : suspendre la progression pour lire un message ou écouter un vocal.
- **Recommencer** : relancer la séquence depuis le premier souhait une fois arrivé à la fin.
- Les repères sous le sapin permettent d'accéder directement à un souhait précis.

Les messages vocaux existants restent accessibles via leur lecteur. La révélation ne crée aucune nouvelle donnée et ne nécessite aucune migration SQL. Les souhaits restent récupérés depuis Supabase (ou depuis le mode local de démonstration).

## Responsive et accessibilité

Sur ordinateur, la scène 3D et la carte du souhait sont affichées côte à côte. Sur tablette et smartphone, elles sont empilées, avec des commandes tactiles de largeur adaptée. Les animations décoratives sont réduites lorsque le système préfère une réduction des mouvements.
