# Signalement et modération des vœux

Cette version ajoute un flux de signalement et un espace de modération réservé aux propriétaires des sapins.

## Fonctionnalités

- Un visiteur connecté à Supabase (y compris avec une session anonyme) peut signaler un vœu public.
- Motifs proposés : contenu inapproprié, spam/publicité, harcèlement/attaque, informations personnelles ou autre.
- Une précision facultative de 300 caractères maximum peut accompagner le signalement.
- Un même compte ne peut signaler qu'une seule fois le même vœu.
- La base limite à cinq signalements par session et par heure.
- Le propriétaire reçoit une notification et retrouve les signalements dans **Mon espace → Signalements à examiner**.
- Le propriétaire peut marquer un signalement comme examiné, le classer sans suite ou retirer le vœu.
- Lorsqu'un vœu est retiré, le texte signalé reste conservé dans l'historique du signalement. Les fichiers vocaux associés sont supprimés par le service de suppression habituel.

## Installation Supabase

1. Ouvrir **Supabase → SQL Editor → New query**.
2. Copier tout le contenu de `supabase/migrations/20261224_wish_moderation.sql`.
3. Exécuter la migration.
4. Vérifier que la table `wish_reports` apparaît dans le schéma `public`.

Ne pas relancer `supabase/schema.sql` ni les migrations précédentes pour cette fonctionnalité. La nouvelle migration est idempotente : elle peut être rejouée si nécessaire.

## Sécurité

- RLS est activé sur `wish_reports`.
- Le reporter ne peut lire que ses propres signalements.
- Le propriétaire ne peut lire et modérer que les signalements attachés à ses propres sapins.
- Les visiteurs ne peuvent pas mettre à jour ni supprimer un signalement.
- Le serveur recopie lui-même le texte du vœu signalé : le client ne peut pas fournir un faux texte d'archive.
- Les champs d'identification, le motif et le texte archivé sont immuables après insertion.
- Une notification `wish_reported` est créée pour le propriétaire.

La limite de cinq signalements par heure s'applique à une identité Supabase. Elle réduit le spam simple, mais ne remplace pas un CAPTCHA contre des abus coordonnés ou la création répétée de sessions anonymes. Avant une ouverture à grande échelle, envisager d'activer la protection CAPTCHA de Supabase Auth et de la relier à l'initialisation des sessions anonymes.

## Tests conseillés

1. Depuis un navigateur invité, signaler un vœu d'un autre utilisateur.
2. Vérifier que le propriétaire reçoit une notification.
3. Ouvrir **Mon espace** avec la session propriétaire et vérifier la présence du signalement.
4. Marquer le signalement comme examiné, puis vérifier que son statut change.
5. Depuis un deuxième signalement, choisir **Retirer le vœu** et vérifier que le vœu disparaît, que son éventuel audio est supprimé et que l'historique du signalement reste présent avec le statut « Vœu retiré ».
6. Essayer de signaler son propre vœu ou de signaler deux fois le même vœu avec la même session : l'opération doit être refusée.
7. Vérifier les interfaces sur ordinateur et smartphone.
