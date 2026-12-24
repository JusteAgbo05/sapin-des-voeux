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
- **Personnaliser** - atelier 3D avec choix de la silhouette du sapin, de l'univers décoratif, du sommet (étoile, flocon ou ange), du style de guirlande, de l'éclairage et de la couleur des nouveaux vœux.
- **Mes vœux** - consultation et gestion des souhaits accrochés.
- **Galerie** - découverte des sapins publics de la communauté, recherche par nom et tri par date ou nombre de vœux.
- **Partager** - export de l'aperçu en PNG et partage via les fonctionnalités disponibles dans le navigateur.
- **Mon espace** - liste des sapins appartenant à la session connectée, consultation des statistiques, renommage, gestion de la visibilité, ouverture/fermeture des nouveaux vœux et suppression des créations.
- **Révélation** - découverte progressive des vœux, mise en lumière de chaque décoration, lecture automatique ou navigation manuelle et écoute des messages vocaux associés.

## Fonctionnalités
- **Compte à rebours de Noël au Bénin :** décompte en direct jusqu’au 25 décembre à minuit, heure du Bénin, visible sur l’écran d’ouverture et dans la barre supérieure persistante.
- **Navigation persistante :** l’en-tête reste accessible pendant le défilement, sur ordinateur comme sur mobile.

- Sapin de Noël en 3D avec Three.js et scène SVG de repli si WebGL n'est pas disponible.
- Rotation du sapin à la souris ou au toucher.
- Jusqu'à 16 vœux, avec six couleurs de décorations.
- Personnalisation avancée enregistrée dans les paramètres JSONB de chaque sapin : silhouette classique/élancée/généreuse, thèmes tradition/hiver/forêt, sommet personnalisable, guirlandes champagne/blanc chaud/multicolores et éclairage.
- Sélection d'une boule pour lire le souhait correspondant.
- Mode « Révéler les vœux » : présentation immersive d'un souhait à la fois, progression par décoration, lecture automatique réglable, navigation précédente/suivante et mise en évidence de la boule sélectionnée dans la scène 3D.
- Ajout et retrait des vœux.
- Liens uniques pour partager un même sapin avec ses proches.
- Synchronisation des nouveaux vœux avec Supabase Realtime.
- Sessions anonymes pour permettre aux invités de participer sans créer de compte.
- Protection du propriétaire par liaison de son adresse e-mail, confirmation puis création d’un mot de passe.
- Connexion du propriétaire depuis un autre appareil à partir du lien de son sapin.
- Galerie communautaire des sapins publics avec recherche, tri et accès direct aux créations.
- Réactions aux vœux : cœur, étoile ou flocon, avec une réaction active par personne et par message.
- Messages vocaux facultatifs de 30 secondes maximum, enregistrés depuis le navigateur et attachés à une décoration.
- Stockage audio privé dans Supabase Storage, avec URL signée pour l’écoute et droits contrôlés par RLS.
- Notification du propriétaire lorsqu’un invité ajoute un message vocal à un vœu.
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

- Node.js 22 ou une version plus récente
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

## Messages vocaux

Pour activer les enregistrements vocaux, exécutez `supabase/migrations/20261223_wish_voice_messages.sql` dans le SQL Editor de Supabase. Cette migration crée la table `wish_voice_messages`, le bucket privé `wish-audios` et les règles RLS/Storage associées. Le détail de la procédure et des limites est décrit dans `docs/VOICE_MESSAGES_SETUP.md`.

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


## Aperçus personnalisés lors du partage

Chaque lien public de sapin (`/sapin/<slug>`) possède désormais une prévisualisation sociale personnalisée. Les robots de WhatsApp et des autres réseaux reçoivent un HTML avec le nom du sapin, une courte description et une image PNG générée à partir de ses paramètres (univers, silhouette, ornement de sommet et nombre de vœux). Les visiteurs humains continuent d'ouvrir l'application React normalement.

Les fonctions Vercel utilisent les variables Supabase déjà configurées : `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`. Elles ne lisent que les sapins publics et restent soumises aux politiques RLS. Aucune clé `Secret` ou `service_role` n'est utilisée. La génération d'image utilise `@vercel/og` et nécessite Node.js 22 ou plus récent.

Voir [`docs/APERCUS_PARTAGE_PERSONNALISES.md`](docs/APERCUS_PARTAGE_PERSONNALISES.md) pour les détails et les commandes de vérification.

## Personnalisation du sapin

Les préférences visuelles sont enregistrées dans la colonne JSONB `settings` de la table `trees`. Aucune migration supplémentaire n'est nécessaire : le schéma initial possède déjà ce champ. Le propriétaire peut prévisualiser ses choix dans l'atelier puis cliquer sur **Enregistrer mon style** pour les conserver. Les visiteurs peuvent choisir la couleur de leur propre vœu, mais les commandes qui changent l'apparence générale du sapin sont réservées à son propriétaire et protégées par les politiques RLS existantes.

Pour les détails sur les options, les droits et les adaptations responsive, consulter [`docs/PERSONNALISATION_SAPIN.md`](docs/PERSONNALISATION_SAPIN.md).

Les choix disponibles sont :

- **Silhouette :** classique, élancée ou généreuse.
- **Univers :** tradition (rouge et or), hiver (bleu et argent) ou forêt (vert et champagne).
- **Sommet :** étoile, flocon ou ange.
- **Guirlande :** champagne, blanc chaud ou multicolore.
- **Éclairage :** activé ou désactivé.
- **Couleur par défaut des vœux :** six finitions disponibles.

L'atelier place la scène 3D en premier sur smartphone, puis empile le catalogue et le formulaire de vœu en panneaux séparés. Les options du propriétaire restent utilisables au toucher et la scène peut être tournée au doigt.

## Personnages et décor vivant (V12)

La scène 3D intègre désormais un Père Noël qui salue les visiteurs, un bonhomme de neige animé et des cadeaux qui flottent très légèrement. Le Père Noël et le bonhomme de neige réagissent lorsqu'un nouveau vœu arrive ; ils peuvent également être touchés/cliqués dans la scène pour déclencher une courte animation. Les personnages sont réduits et repositionnés sur les vues étroites afin de préserver la place du sapin. Une représentation SVG simplifiée reste disponible lorsque WebGL n'est pas pris en charge.

## Animation du traîneau

Voir `docs/TRAINEAU_NOEL_V13.md`.

## Village de Noël (V14)

La scène 3D comprend désormais un village hivernal en arrière-plan : chalets aux fenêtres chaleureuses, toitures enneigées, couronnes, guirlandes, cheminées avec fumée animée, sapins enneigés, lanternes et chemin courbe. Le village reste derrière le sapin, le Père Noël et le bonhomme de neige pour préserver la hiérarchie visuelle. Une version simplifiée est également dessinée dans le fallback SVG lorsque WebGL est indisponible. Le groupe décoratif est adapté aux écrans étroits et n'ajoute aucune dépendance ou migration Supabase.

Voir [`docs/VILLAGE_NOEL_V14.md`](docs/VILLAGE_NOEL_V14.md).

## Cadeaux interactifs

Quatre surprises se débloquent à mesure que le sapin reçoit des vœux : à 4, 8, 12 et 16 vœux. Les cadeaux s'ouvrent dans la scène 3D et révèlent un message festif. Les découvertes sont mémorisées localement par sapin et par navigateur ; aucune migration Supabase n'est requise. Voir `docs/CADEAUX_INTERACTIFS_V15.md`.

## Modération communautaire

Les visiteurs peuvent signaler un vœu. Le propriétaire traite les signalements depuis son espace personnel. Voir `docs/MODERATION_SETUP.md` et appliquer la migration `supabase/migrations/20261224_wish_moderation.sql`.
