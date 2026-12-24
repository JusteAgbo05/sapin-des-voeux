# Cadeaux interactifs — V15

Cette version ajoute quatre surprises qui se débloquent progressivement selon le nombre de vœux présents sur le sapin :

| Palier | Surprise |
|---:|---|
| 4 vœux | L’étoile porte-bonheur |
| 8 vœux | Le flocon de douceur |
| 12 vœux | La clochette du partage |
| 16 vœux | La couronne des vœux |

## Fonctionnement

- Les cadeaux sont présents au pied du sapin 3D.
- Lorsqu'un palier est atteint, le cadeau correspondant reçoit un halo discret.
- Un clic ou un toucher sur un cadeau débloqué anime son couvercle et révèle une étoile lumineuse.
- Une carte présente le message de la surprise.
- Le panneau « Les surprises de Nicolas » dans l'atelier indique les paliers atteints et permet aussi d'ouvrir une surprise sans viser précisément le modèle 3D.
- Les découvertes sont mémorisées localement par sapin et par navigateur.
- Le rendu SVG de secours conserve l'accès aux deux premiers cadeaux.

## Stockage et sécurité

Aucune nouvelle table Supabase, migration SQL, variable d'environnement ou dépendance npm n'est nécessaire. Les paliers sont calculés à partir du nombre de vœux déjà chargés pour le sapin. L'état « découvert » est enregistré dans `localStorage` par identifiant de sapin ; il n'est donc pas partagé entre les appareils et n'accorde aucun droit supplémentaire sur le sapin.

## Responsive et accessibilité

Le panneau de progression passe sur une seule colonne sur smartphone. Les surprises disposent d'un dialogue accessible, d'un bouton de fermeture et d'une fermeture avec la touche Échap. Les animations CSS respectent `prefers-reduced-motion`, et l'ouverture 3D est instantanée lorsque cette préférence est activée.
