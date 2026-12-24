# Personnalisation du sapin

La personnalisation du sapin est disponible dans l'atelier **Personnaliser**. Les changements sont visibles immédiatement dans l'aperçu 3D ; le propriétaire doit ensuite cliquer sur **Enregistrer mon style** pour les conserver.

## Options disponibles

- **Silhouette** : classique, élancée ou généreuse.
- **Univers décoratif** : tradition (rouge et or), hiver (bleu et argent) ou forêt (vert et champagne).
- **Sommet** : étoile, flocon ou ange.
- **Guirlande** : champagne, blanc chaud ou multicolore.
- **Éclairage** : allumé ou éteint.
- **Couleur par défaut des nouveaux vœux** : six couleurs.

Les thèmes modifient les couleurs du cœur du sapin, des branches, des aiguilles, des ornements, du sommet, de la neige et des ampoules de la guirlande. Les silhouettes ajustent les proportions du modèle 3D.

## Stockage Supabase

Les réglages sont stockés dans la colonne JSONB `settings` de `public.trees`. Le schéma initial contient déjà cette colonne : **aucune migration SQL supplémentaire n'est nécessaire** pour cette fonctionnalité.

La mise à jour passe par `updateOwnedTree()` et reste limitée au propriétaire du sapin. Les invités peuvent choisir la couleur de leur propre décoration, mais ils ne peuvent pas modifier l'apparence générale du sapin.

## Responsive et performances

- Sur ordinateur, le catalogue, la scène 3D et le formulaire de vœu sont présentés dans trois zones distinctes.
- Sur tablette, la scène 3D occupe la première ligne et les panneaux passent en deux colonnes.
- Sur smartphone, la scène reste en premier, suivie du catalogue puis du formulaire ; les choix sont dimensionnés pour l'interaction tactile.
- Le ratio de pixels du rendu WebGL est plafonné plus bas sur les petits écrans afin de réduire la charge graphique.
- La scène SVG de secours conserve les choix principaux si WebGL n'est pas disponible.

## Fichiers concernés

- `src/treeCustomization.js` : valeurs par défaut, validation et catalogue des options.
- `src/Tree.jsx` : matériaux, silhouettes, ornements et rendu 3D/SVG.
- `src/App.jsx` : état de l'atelier et enregistrement des préférences.
- `src/style.css` : mise en page, états sélectionnés et adaptations responsive.
