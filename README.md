# 🎄 Le sapin des vœux

<p align="center">
  <strong>Une lumière pour chaque souhait.</strong>
</p>

<p align="center">
  Une expérience de Noël interactive et immersive développée dans le cadre du Christmas Dev Challenge 2026 au Bénin.
</p>

<p align="center">
  <img src="docs/preview.svg" alt="Aperçu de la plateforme Le sapin des vœux" width="100%">
</p>

## À propos du projet

**Le sapin des vœux** est une expérience web interactive qui invite chaque visiteur à accrocher un souhait sur un sapin de Noël en 3D.

Chaque souhait devient une boule de Noël lumineuse qui vient décorer progressivement le sapin. Le visiteur peut personnaliser sa décoration, explorer le sapin, découvrir les souhaits déjà accrochés et partager son expérience.

L'objectif est de proposer une expérience numérique de Noël à la fois esthétique, interactive et accessible.

## Fonctionnalités

- **Sapin de Noël en 3D :** scène interactive développée avec Three.js.
- **Expérience immersive :** environnement nocturne, décorations, guirlandes lumineuses et ambiance hivernale.
- **Ajout de vœux :** possibilité d'accrocher jusqu'à 16 souhaits.
- **Personnalisation :** choix parmi plusieurs couleurs de boules de Noël.
- **Interaction 3D :** rotation du sapin à la souris ou au toucher.
- **Découverte des vœux :** sélection d'une boule pour afficher le souhait correspondant.
- **Gestion des vœux :** possibilité de décrocher un souhait.
- **Sauvegarde locale :** conservation des vœux dans le navigateur avec `localStorage`.
- **Ambiance musicale :** musique de Noël activable et désactivable à tout moment.
- **Exportation :** possibilité d'enregistrer une image du sapin au format PNG.
- **Partage :** fonctionnalité de partage adaptée aux capacités du navigateur.
- **Accessibilité :** prise en compte des préférences de réduction des animations et solution de repli lorsque WebGL n'est pas disponible.

## Technologies utilisées

| Technologie | Utilisation |
|---|---|
| React 18 | Construction de l'interface utilisateur |
| Three.js | Création et rendu de la scène 3D |
| JavaScript (ES6+) | Logique et interactions |
| CSS3 | Mise en page, animations et responsive design |
| Vite | Environnement de développement et compilation |

## Installation et utilisation

### Prérequis

- Node.js 20 ou une version LTS récente.
- npm.

### 1. Cloner le dépôt

```bash
git clone https://github.com/JusteAgbo05/sapin-des-voeux.git
```

### 2. Accéder au projet

```bash
cd sapin-des-voeux
```

### 3. Installer les dépendances

```bash
npm install
```

### 4. Lancer le serveur de développement

```bash
npm run dev
```

Le projet sera accessible à l'adresse indiquée dans le terminal, généralement :

`http://localhost:5173`

## Compilation et déploiement

Pour générer la version de production :

```bash
npm run build
```

Pour prévisualiser cette version localement :

```bash
npm run preview
```

Les fichiers prêts à être déployés seront générés dans le dossier `dist/`.

Le projet peut être déployé sur des plateformes d'hébergement compatibles avec Vite, notamment Vercel et Netlify.

## Structure du projet

```text
sapin-des-voeux/
│
├── public/
│   └── audio/
│       └── ambiance-noel.mp3
│
├── docs/
│   └── preview.svg
│
├── src/
│   ├── App.jsx
│   ├── Tree.jsx
│   ├── main.jsx
│   ├── music.js
│   ├── saveImage.js
│   └── style.css
│
├── .gitignore
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## Gestion des données

Les souhaits sont actuellement enregistrés localement dans le navigateur à l'aide de `localStorage`.

Cela signifie que les souhaits d'un visiteur sont conservés sur son propre appareil, mais ne sont pas automatiquement synchronisés avec ceux des autres visiteurs.

## Ambiance musicale

La musique est stockée dans :

`public/audio/ambiance-noel.mp3`

Elle est accessible depuis l'application à l'adresse :

`/audio/ambiance-noel.mp3`

L'utilisateur conserve le contrôle de la lecture et peut activer ou désactiver la musique à tout moment.

## Projet réalisé pour

**Christmas Dev Challenge 2026 - Bénin**

*Un vœu. Une lumière. Une magie à partager.*