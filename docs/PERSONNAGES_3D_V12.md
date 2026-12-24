# Décor vivant - V12

Cette évolution enrichit la scène Three.js sans ajouter de dépendance ni modifier Supabase.

## Éléments ajoutés

- Père Noël stylisé en 3D : manteau, ceinture, barbe, bonnet, sac et lanterne ; il effectue un salut doux.
- Bonhomme de neige en 3D : chapeau, écharpe, nez en carotte, boutons et bras en branches ; il oscille légèrement.
- Cadeaux animés : léger mouvement vertical et rotation subtile, avec des phases différentes.
- Réactions : le Père Noël et le bonhomme de neige réagissent à un clic/toucher ; l'arrivée d'un nouveau vœu déclenche aussi une courte célébration.
- Adaptation responsive : personnages réduits et rapprochés du sapin dans les scènes étroites.
- Fallback : formes SVG simples si WebGL est indisponible.

## Notes techniques

- Les personnages sont construits avec des géométries primitives Three.js, sans modèle externe ni nouvelle bibliothèque.
- Les objets et matériaux sont libérés par le nettoyage de scène déjà présent dans `Tree.jsx`.
- Les animations sont désactivées lorsque `prefers-reduced-motion: reduce` est actif.
- Aucune migration SQL ni variable d'environnement supplémentaire n'est requise.
