# Village de Noël en arrière-plan - V14

La scène 3D intègre désormais un petit village hivernal placé derrière le sapin et les personnages principaux.

## Éléments ajoutés

- Deux chalets détaillés et une maison plus lointaine, avec pignons, toitures enneigées, fenêtres chaudes, porte, couronne et guirlande lumineuse.
- Fumée discrète animée au-dessus des cheminées.
- Plusieurs sapins enneigés de tailles différentes pour créer de la profondeur.
- Des lanternes le long d'un chemin enneigé, avec une variation légère de leur lumière.
- Des reliefs de neige et un chemin courbe entre les chalets.
- Une version SVG simplifiée du village lorsque WebGL n'est pas disponible.

## Responsive et performances

Le groupe du village est légèrement réduit sur les vues étroites afin de garder le sapin, le Père Noël et le bonhomme de neige au premier plan. Les éléments du décor n'activent pas de nouvelles ombres dynamiques ; les fenêtres utilisent principalement des matériaux émissifs et les animations se limitent à la fumée et à de petites variations lumineuses.

Aucune dépendance npm, variable d'environnement, table Supabase ou migration SQL supplémentaire n'est nécessaire.

## Vérification

Lancer `npm run dev`, vérifier la scène sur ordinateur et téléphone, puis exécuter `npm run build` avant le déploiement.
