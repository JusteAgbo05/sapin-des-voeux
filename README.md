# Le sapin des vœux

**Une lumière pour chaque souhait.**

Une expérience de Noël interactive réalisée dans le cadre du **Christmas Dev Challenge 2026 – Bénin**. Les visiteurs peuvent découvrir un sapin en 3D, choisir la couleur de leurs décorations, accrocher leurs souhaits et partager une image de leur création.

<p align="center">
  <img src="docs/preview.svg" alt="Aperçu de la plateforme Le sapin des vœux" width="100%" />
</p>

## L'expérience

La plateforme s'organise autour de quatre espaces :

- **Accueil** – découverte de l'univers et accès à l'atelier.
- **Personnaliser** – exploration du sapin en 3D, choix de la couleur des boules et activation de l'éclairage.
- **Mes vœux** – consultation et gestion des souhaits accrochés.
- **Partager** – export de l'aperçu en PNG et partage via les fonctionnalités disponibles dans le navigateur.

## Fonctionnalités

- Sapin de Noël en 3D avec Three.js et scène SVG de repli si WebGL n'est pas disponible.
- Rotation du sapin à la souris ou au toucher.
- Jusqu'à 16 vœux, avec six couleurs de décorations.
- Sélection d'une boule pour lire le souhait correspondant.
- Ajout et retrait des vœux.
- Sauvegarde locale des vœux dans le navigateur avec `localStorage`.
- Ambiance musicale activable ou désactivable.
- Export de l'aperçu en PNG et partage lorsque le navigateur le permet.
- Interface responsive et prise en compte de la préférence de réduction des animations.

> **À propos des données :** les vœux sont actuellement conservés dans le navigateur de chaque visiteur. Ils ne sont pas synchronisés entre plusieurs appareils ou utilisateurs. Le partage transmet l'image et/ou l'adresse de la page, pas une base de vœux collaborative.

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
