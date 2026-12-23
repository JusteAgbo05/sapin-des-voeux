# Le sapin des vœux

**Une lumière pour chaque souhait.**

Une expérience de Noël interactive réalisée dans le cadre du **Christmas Dev Challenge 2026 - Bénin**. Les visiteurs peuvent découvrir un sapin en 3D, choisir la couleur de leurs décorations, accrocher leurs souhaits et partager une image de leur création.

<p align="center">
  <img src="docs/preview.svg" alt="Aperçu de la plateforme Le sapin des vœux" width="100%" />
</p>

## L'expérience

À la première visite de chaque session, une introduction plein écran présente l’illustration de couverture et révèle « Merry Christmas » lettre après lettre. Le visiteur peut activer la musique, passer l’introduction ou entrer dans la plateforme.

La plateforme s'organise autour de six espaces :

- **Accueil** - découverte de l'univers et accès à l'atelier.
- **Personnaliser** - exploration du sapin en 3D, choix de la couleur des boules et activation de l'éclairage.
- **Mes vœux** - consultation et gestion des souhaits accrochés.
- **Galerie** - découverte des sapins publics de la communauté, recherche par nom et tri par date ou nombre de vœux.
- **Partager** - export de l'aperçu en PNG et partage via les fonctionnalités disponibles dans le navigateur.
- **Mon espace** - liste des sapins appartenant à la session connectée, consultation des statistiques, renommage, gestion de la visibilité, ouverture/fermeture des nouveaux vœux et suppression des créations.

## Fonctionnalités

- Sapin de Noël en 3D avec Three.js et scène SVG de repli si WebGL n'est pas disponible.
- Rotation du sapin à la souris ou au toucher.
- Jusqu'à 16 vœux, avec six couleurs de décorations.
- Sélection d'une boule pour lire le souhait correspondant.
- Ajout et retrait des vœux.
- Liens uniques pour partager un même sapin avec ses proches.
- Synchronisation des nouveaux vœux avec Supabase Realtime.
- Sessions anonymes pour permettre aux invités de participer sans créer de compte.
- Protection du propriétaire par liaison de son adresse e-mail, confirmation puis création d’un mot de passe.
- Connexion du propriétaire depuis un autre appareil à partir du lien de son sapin.
- Galerie communautaire des sapins publics avec recherche, tri et accès direct aux créations.
- Réactions aux vœux : cœur, étoile ou flocon, avec une réaction active par personne et par message.
- Centre de notifications privé pour les nouveaux vœux reçus et les réactions, avec mise à jour en temps réel.
- Espace personnel pour retrouver ses sapins, consulter le nombre de vœux reçus et gérer les paramètres de chaque création.
- Sauvegarde de l’identifiant du sapin courant dans le navigateur avec `localStorage`.
- Ambiance musicale activable ou désactivable.
- Export de l'aperçu en PNG et partage lorsque le navigateur le permet.
- Interface responsive et prise en compte de la préférence de réduction des animations.
- Écran d’ouverture mémorisé pendant la session avec `sessionStorage`.

> **À propos des données :** lorsque Supabase est configuré, les vœux sont enregistrés dans PostgreSQL et synchronisés entre les visiteurs d’un même sapin. Sans configuration Supabase, l’application conserve un mode local de démonstration.

## Technologies

- React 18
- Three.js
- JavaScript (ES modules)
- Vite
- HTML5 et CSS3
- WebGL

## Installation

### Prérequis

- Node.js 20 ou une version LTS récente
- npm

### Démarrer en local

```bash
git clone https://github.com/VOTRE-UTILISATEUR/VOTRE-DEPOT.git
cd sapin-des-voeux
npm install
npm run dev
```

Vite affiche l'adresse locale dans le terminal (généralement `http://localhost:5173`).

### Construire et prévisualiser la version de production

```bash
npm run build
npm run preview
```

Les fichiers prêts à être déployés sont générés dans `dist/`.

## Ressources visuelles

L’image de couverture de l’introduction est conservée dans `public/images/christmas-cover.webp`. Elle est servie par Vite à l’adresse `/images/christmas-cover.webp`.

## Musique

Le fichier audio est placé dans `public/audio/ambiance-noel.mp3` et servi à l'adresse `/audio/ambiance-noel.mp3`. Vérifiez que la licence du morceau autorise sa diffusion sur le site déployé et conservez toute attribution exigée par sa source.

Si le fichier audio est remplacé, gardez le même nom ou adaptez le chemin dans `src/music.js`.

## Déploiement

Le projet peut être déployé sur Vercel ou sur toute plateforme compatible avec les sites statiques Vite.

- **Commande de build :** `npm run build`
- **Dossier de sortie :** `dist`

## Crédits

Projet créé pour le **Christmas Dev Challenge 2026 – Bénin**.

*Un vœu. Une lumière. Une magie à partager.*

## Galerie communautaire

La galerie affiche les 36 sapins publics les plus récents. Elle ne présente pas les sapins privés ; l’accès aux données publiques est filtré par les politiques Row Level Security. Les visiteurs peuvent rechercher une création par son nom, trier les résultats par date ou nombre de vœux, puis ouvrir un sapin depuis sa carte. Les miniatures sont générées en CSS pour éviter de créer une scène Three.js par carte et préserver les performances sur mobile.

## Backend collaboratif (Supabase)

Le projet peut fonctionner en mode local (sans variables Supabase) ou en mode collaboratif avec Supabase. En mode Supabase, chaque sapin possède un lien unique `/sapin/<slug>`, les vœux sont stockés dans PostgreSQL et les changements sont diffusés avec Realtime. Les visiteurs utilisent une session anonyme : aucune adresse e-mail n'est demandée pour accrocher un vœu.

Pour configurer le backend, consulter [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md), puis exécuter [`supabase/schema.sql`](supabase/schema.sql) dans le SQL Editor de Supabase. Copier `.env.example` vers `.env.local` et renseigner `VITE_SUPABASE_URL` ainsi que `VITE_SUPABASE_PUBLISHABLE_KEY`.

La clé Publishable est destinée au frontend ; ne jamais exposer une clé Secret ou `service_role`. Les tables sont protégées par Row Level Security (RLS). Les visiteurs peuvent accrocher des vœux avec une session anonyme. Le propriétaire peut lier cette session à une adresse e-mail et un mot de passe depuis l’espace **Partager**. Pour retrouver les droits propriétaire sur un autre appareil, ouvrez le lien du sapin puis utilisez le formulaire de connexion. La configuration des URL de redirection est décrite dans `docs/SUPABASE_SETUP.md`.


## Réactions et notifications

Les réactions et le centre de notifications nécessitent une migration SQL complémentaire. Après le schéma initial, ouvrez `supabase/migrations/20261223_reactions_notifications.sql`, copiez son contenu dans Supabase **SQL Editor**, puis exécutez-le. Cette migration crée `wish_reactions` et `notifications`, leurs politiques RLS, les déclencheurs de notification et les publications Realtime correspondantes.

Les notifications sont privées : seul leur destinataire peut les consulter et les marquer comme lues. Les réactions sont limitées à une par utilisateur et par vœu ; une personne peut changer sa réaction ou la retirer.

## Partage et identité visuelle du navigateur

La carte de prévisualisation utilisée lors du partage (WhatsApp et autres réseaux) est servie publiquement depuis `public/images/og-sapin-des-voeux.jpg` au format 1200 × 630. Les métadonnées Open Graph et Twitter correspondantes sont définies directement dans `index.html`.

Le favicon et les icônes de l'application sont disponibles dans `public/` : `favicon.svg`, `favicon.ico`, `favicon-32x32.png`, `apple-touch-icon.png` et les icônes Android référencées dans `site.webmanifest`.
