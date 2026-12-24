# Configuration de Supabase - Le sapin des vœux

Cette première intégration permet de créer un sapin personnel, de lui attribuer une URL partageable et d'enregistrer les vœux dans PostgreSQL. Les visiteurs peuvent ajouter leurs vœux sans créer de compte avec une adresse e-mail : l'application utilise une session Supabase anonyme.

## 1. Créer le projet Supabase

1. Ouvrir https://supabase.com/dashboard.
2. Créer un nouveau projet et choisir un mot de passe fort pour la base de données.
3. Attendre que le projet soit prêt.

## 2. Créer les tables et les règles de sécurité

1. Dans le tableau de bord Supabase, ouvrir **SQL Editor**.
2. Ouvrir le fichier `supabase/schema.sql` dans ce dépôt.
3. Copier tout son contenu dans une nouvelle requête SQL.
4. Exécuter la requête.

Le script crée les tables `trees` et `wishes`, leurs index, les règles Row Level Security (RLS), l'attribution atomique des emplacements et l'abonnement Realtime sur les vœux.

## 3. Autoriser les sessions anonymes

Dans Supabase, ouvrir **Authentication** puis les paramètres des fournisseurs / utilisateurs et activer **Allow anonymous sign-ins** (ou **Anonymous Sign-Ins**, selon l'interface).

Cette option est nécessaire pour que les visiteurs puissent accrocher un vœu sans adresse e-mail. Pour une mise en production plus large, prévoir une protection anti-abus telle qu'un CAPTCHA ou Cloudflare Turnstile et surveiller les limites de création de sessions anonymes.

## 4. Récupérer les paramètres du projet

Dans le tableau de bord, ouvrir **Connect** ou **Project Settings > API Keys** et récupérer :

- l'URL du projet Supabase ;
- la clé **Publishable** qui commence par `sb_publishable_`.

Ne pas utiliser la clé **Secret** (`sb_secret_`) dans le navigateur. Ne jamais préfixer une clé secrète par `VITE_` ni la committer dans Git.

## 5. Configurer le frontend local

À la racine du projet :

```bash
cp .env.example .env.local
```

Ouvrir `.env.local` et remplacer les valeurs d'exemple :

```env
VITE_SUPABASE_URL=https://VOTRE-PROJET.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_VOTRE_CLE
```

Installer les dépendances (cela met également à jour `package-lock.json`) puis démarrer Vite :

```bash
npm install
npm run dev
```

Vérifier que le bouton **Créer mon sapin** crée bien un sapin et que l'indicateur de synchronisation passe à **En ligne**.

## 6. Configurer Vercel

Dans Vercel : **Project > Settings > Environment Variables**, ajouter les deux variables suivantes pour Production, Preview et Development si ces environnements sont utilisés :

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`

Enregistrer les variables puis déclencher un nouveau déploiement. Le fichier `vercel.json` contient la réécriture de `/sapin/:slug` vers l'application Vite afin que les liens partagés fonctionnent aussi lorsqu'ils sont ouverts directement.

## 7. Fonctionnement prévu

- Le premier clic sur **Créer mon sapin** crée un enregistrement dans `trees` et ouvre `/sapin/<slug>`.
- Le propriétaire peut copier et partager cette URL.
- Un visiteur qui ouvre le lien voit le même sapin et les mêmes vœux.
- Lorsqu'il ajoute un vœu, celui-ci est enregistré dans `wishes` et les autres visiteurs reçoivent l'événement Realtime.
- Un sapin peut recevoir au maximum 16 vœux ; le contrôle est appliqué côté base de données pour gérer les ajouts simultanés.
- L'auteur d'un vœu peut retirer son propre message ; le propriétaire du sapin peut modérer tous les messages de son sapin.

## Identité et récupération du propriétaire

Les visiteurs peuvent participer avec une session anonyme. Le propriétaire peut ensuite lier cette session à une adresse e-mail et définir un mot de passe depuis l'espace **Partager**. Pour retrouver les droits propriétaire sur un autre appareil, ouvrez d'abord le lien du sapin puis utilisez le formulaire **Retrouver mon accès** avec ces identifiants. La page « Mon espace » permet de retrouver les sapins appartenant à la session courante sans devoir conserver leurs liens. Le propriétaire peut y renommer un sapin, le rendre public ou privé, ouvrir ou fermer l’ajout de nouveaux vœux et le supprimer. Ces opérations utilisent les colonnes et politiques RLS créées par le schéma initial ; aucune migration SQL supplémentaire n’est requise.

## Espace personnel et gestion des sapins

La navigation **Mon espace** charge les sapins dont `owner_id` correspond à l’utilisateur Supabase actuellement connecté. La politique RLS « Owners can update their trees » autorise uniquement leur propriétaire à modifier `name`, `is_public` et `accepts_wishes`, et la politique « Owners can delete their trees » réserve la suppression au propriétaire. La suppression d’un sapin entraîne celle des vœux associés grâce à la contrainte `ON DELETE CASCADE`. Les visiteurs ne voient pas les sapins privés et ne peuvent pas modifier les paramètres. Aucune clé secrète ni fonction privilégiée n’est utilisée depuis le navigateur.

## Vérifications de sécurité

Les tables exposées ont RLS activé. Les permissions de lecture et d'écriture sont limitées par des politiques ; la clé Publishable est publique par conception et ne remplace pas les politiques RLS. Vérifier les politiques avant d'ajouter de nouvelles tables ou de nouveaux champs accessibles depuis le navigateur.

## 8. Protéger le compte propriétaire

Dans la page **Authentication > URL Configuration** du tableau de bord Supabase, ajoutez les adresses de redirection autorisées utilisées par votre application :

- Développement local : `http://localhost:5173/**`
- Production : `https://VOTRE-DOMAINE-VERCEL.vercel.app/**`

Remplacez le domaine d'exemple par le vrai domaine Vercel du projet. Si vous utilisez un domaine personnalisé, ajoutez-le également.

Dans **Authentication > Sign In / Providers**, gardez la confirmation des e-mails activée. Depuis l'espace **Partager**, le propriétaire peut saisir son adresse e-mail. Supabase envoie un lien de confirmation ; ouvrez-le dans le même navigateur que celui où le sapin a été créé afin que la session existante soit conservée. Après confirmation, l'application propose de définir un mot de passe. Sur un autre appareil, ouvrez le lien du sapin puis utilisez le formulaire de connexion dans l'espace **Partager** pour retrouver les droits propriétaire.

Le service e-mail par défaut de Supabase est limité et destiné aux essais ; pour une utilisation réelle, configurez un fournisseur SMTP personnalisé dans les paramètres Auth. Ne partagez jamais de mot de passe ou de clé secrète dans le code frontend.

Cette opération utilise `auth.updateUser({ email })` sur la session anonyme existante : elle conserve le même identifiant utilisateur, donc le champ `owner_id` des sapins n'est pas modifié. Après définition du mot de passe, la session est actualisée afin que le jeton ne porte plus la revendication `is_anonymous`.

**Important :** si l'adresse saisie existe déjà dans un autre compte Supabase, la liaison est refusée. Ne faites pas un `signUp()` pour contourner ce cas : cela créerait une autre identité et ne transférerait pas automatiquement les sapins. Un parcours de fusion sécurisé devra être ajouté avant de prendre en charge ce scénario.

## Galerie communautaire

La galerie lit les sapins dont `is_public = true` et affiche les 36 plus récents. Elle récupère uniquement les champs nécessaires aux cartes (nom, slug, date, état des contributions et capacité), puis agrège le nombre de vœux associés. Les policies RLS existantes autorisent déjà la lecture des sapins publics et de leurs vœux ; aucune migration SQL supplémentaire n'est requise. Les sapins privés ne sont pas retournés par la requête publique.

L'interface propose une recherche par nom et un tri par date ou nombre de vœux. Les cartes utilisent des miniatures CSS légères plutôt que d'instancier plusieurs scènes Three.js, afin de limiter la charge et de mieux préserver les performances sur mobile.


## Migration — réactions et notifications

Après avoir installé le schéma initial (`supabase/schema.sql`), exécutez une seule fois le fichier `supabase/migrations/20261223_reactions_notifications.sql` dans **Supabase → SQL Editor**.

Cette migration ajoute :

- `wish_reactions` : une réaction active par utilisateur et par vœu (`heart`, `star` ou `snowflake`) ;
- `notifications` : notifications privées lorsqu'un nouveau vœu est ajouté au sapin du propriétaire ou lorsqu'un vœu reçoit une réaction ;
- les politiques RLS et privilèges minimaux ;
- les déclencheurs SQL qui créent les notifications côté base ;
- les événements Realtime pour les réactions et les notifications.

N'accordez pas de droit d'insertion direct sur `notifications` au navigateur : les lignes sont créées par les déclencheurs SQL. Seul le destinataire peut lire ses notifications et modifier leur champ `is_read`.

## Migration — signalement et modération communautaire

Après les migrations réactions/notifications et messages vocaux, exécutez `supabase/migrations/20261224_wish_moderation.sql` dans **Supabase → SQL Editor**.

Cette migration crée la table privée `wish_reports`, les politiques RLS, les déclencheurs de validation et de notification, puis active Realtime. Un visiteur peut signaler un vœu public ; le propriétaire retrouve les signalements dans **Mon espace → Signalements à examiner**. Il peut marquer un signalement comme examiné, le classer sans suite ou retirer le vœu. Le texte signalé est conservé dans l'historique même si le vœu est retiré.

La base limite à cinq signalements par session Supabase et par heure, et empêche un utilisateur de signaler son propre vœu ou de signaler deux fois le même vœu. Cette limite constitue une protection de base ; elle ne remplace pas un CAPTCHA contre des abus coordonnés.

Voir `docs/MODERATION_SETUP.md` pour le parcours de test et les détails des permissions.
