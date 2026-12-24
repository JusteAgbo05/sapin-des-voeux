# Aperçus personnalisés des sapins partagés

Cette version génère des métadonnées Open Graph et une image PNG propres à chaque sapin public.

## Fonctionnement

- Les liens visiteurs restent au format `/sapin/<slug>`.
- Les navigateurs classiques sont réécrits vers l'application React comme auparavant.
- Les robots sociaux connus (WhatsApp/Facebook, X, LinkedIn, Telegram, Discord, Slack, Pinterest, etc.) sont réécrits vers `/api/share-preview?slug=<slug>`.
- La page HTML de prévisualisation lit uniquement les sapins publics avec la clé Supabase publishable et les politiques RLS existantes.
- L'image `/api/og-image?slug=<slug>` est générée dynamiquement au format PNG 1200 × 630. Elle reprend le nom du sapin, son univers décoratif, sa silhouette, son ornement de sommet et le nombre de vœux.

L'image est une carte sociale illustrée à partir des paramètres du sapin ; ce n'est pas une capture photographique du rendu Three.js.

## Configuration

Les fonctions Vercel réutilisent les variables déjà utilisées par le frontend :

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Ces variables doivent être présentes dans les environnements Vercel Production et Preview. Aucune clé Secret ou service-role n'est utilisée.

La génération d'image utilise `@vercel/og` et nécessite Node.js 22 ou plus récent. Le projet déclare cette exigence dans `package.json`.

## Vérification après déploiement

1. Ouvrir directement `https://<domaine>/api/og-image?slug=<slug-public>` : une image PNG doit s'afficher.
2. Ouvrir `https://<domaine>/api/share-preview?slug=<slug-public>` : le HTML doit inclure les balises `og:title`, `og:description`, `og:image` et `twitter:card`.
3. Vérifier le comportement crawler :

```bash
curl -A "WhatsApp" -s "https://<domaine>/sapin/<slug-public>" | grep -E 'og:title|og:image|twitter:card'
```

4. Vérifier le comportement navigateur : ouvrir le même lien normalement ; il doit toujours charger l'application React et le sapin concerné.

Les aperçus sociaux peuvent rester en cache chez WhatsApp ou d'autres plateformes. Pour un test initial, ajouter un paramètre de requête différent au lien partagé peut provoquer une nouvelle lecture, selon la plateforme.

## Sécurité et visibilité

Les fonctions ne renvoient que les sapins dont `is_public = true`. Les sapins privés renvoient une réponse 404 et ne dévoilent ni nom, ni paramètres, ni nombre de vœux.
