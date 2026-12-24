# Messages vocaux - configuration Supabase

Cette fonctionnalité permet d'ajouter un enregistrement vocal de 30 secondes maximum à un vœu. Le fichier audio est conservé dans un bucket privé Supabase Storage ; l'application génère une URL signée lorsqu'un visiteur autorisé souhaite l'écouter.

## Installation de la migration

Dans Supabase, ouvrir **SQL Editor → New query**, puis copier et exécuter le contenu de :

```text
supabase/migrations/20261223_wish_voice_messages.sql
```

Cette migration :

- crée la table `wish_voice_messages` ;
- crée le bucket privé `wish-audios` avec une limite de 3 Mo et les types audio autorisés ;
- ajoute les règles RLS de lecture, d'envoi et de suppression ;
- ajoute l'événement de notification `voice_added` ;
- active Realtime pour les métadonnées des messages vocaux.

Ne relancez pas `supabase/schema.sql` : il s'agit d'une migration complémentaire.

## Fonctionnement côté visiteur

1. Le visiteur rédige son vœu dans l'atelier.
2. Il peut enregistrer un message vocal de 30 secondes maximum.
3. Il écoute l'aperçu local, puis accroche le vœu.
4. Le vœu est enregistré dans `wishes`, puis le fichier audio est envoyé dans `wish-audios`.
5. Les autres visiteurs autorisés voient le bouton d'écoute sur la décoration.

Un vœu ne peut recevoir qu'un seul message vocal. Seul l'auteur du vœu peut lui joindre cet enregistrement. Le propriétaire du sapin et l'auteur du vœu peuvent supprimer la décoration ; le fichier audio associé est alors supprimé du stockage par l'application.

## Limites et compatibilité

- Durée maximale : 30 secondes.
- Taille maximale : 3 Mo.
- Formats acceptés : WebM, MP4/M4A, OGG, MP3 et WAV (selon les capacités du navigateur).
- L'accès au microphone requiert une permission de l'utilisateur et un contexte sécurisé HTTPS (ou localhost en développement).
- Le bucket est privé : les fichiers ne sont pas exposés par une URL publique permanente. Une URL signée est générée à la demande pour 15 minutes.
- La fonctionnalité repose sur les sessions Supabase existantes ; les invités peuvent rester anonymes.

## Vérification

Après exécution de la migration :

1. Ouvrir un sapin public dans l'application.
2. Rédiger un vœu et enregistrer un court message vocal.
3. Prévisualiser l'audio avant d'accrocher le vœu.
4. Vérifier que la ligne apparaît dans `wish_voice_messages` et que le fichier apparaît dans Storage → `wish-audios`.
5. Ouvrir le même sapin dans un autre navigateur et écouter le message vocal.
6. Vérifier que le propriétaire reçoit une notification lorsqu'un invité joint un message vocal à son vœu.
7. Supprimer le vœu et vérifier que le fichier audio correspondant est également supprimé.
