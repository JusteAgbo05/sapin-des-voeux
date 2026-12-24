# Compteur de Noël et navigation persistante

## Compteur

Le composant `src/components/ChristmasCountdown/ChristmasCountdown.jsx` calcule le temps restant jusqu’au 25 décembre à 00:00 dans le fuseau `Africa/Porto-Novo`. Le Bénin étant à UTC+1 sans changement saisonnier d’heure, l’instant cible est calculé à 23:00 UTC le 24 décembre. Le compteur s’actualise chaque seconde et se transforme en message « Joyeux Noël ! » pendant la journée du 25 décembre au Bénin.

Le composant est rendu dans deux endroits :
- `ChristmasIntro.jsx`, avec le style d’ouverture ;
- `App.jsx`, dans le bandeau supérieur commun à toutes les rubriques.

## En-tête persistant

Le compteur et le header de la plateforme sont regroupés dans `.site-chrome`, qui utilise `position: sticky; top: 0`. Le conteneur principal utilise `overflow: clip` afin de conserver le rognage visuel sans créer de conteneur de défilement qui empêcherait le sticky de fonctionner. Les marges négatives du bandeau lui permettent de rester bord à bord, y compris sur mobile.

Le CSS du compteur se trouve dans `src/components/ChristmasCountdown/ChristmasCountdown.css`; les règles de navigation persistante sont dans `src/style.css`. Les animations respectent `prefers-reduced-motion`.
