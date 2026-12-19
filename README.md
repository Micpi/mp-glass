# MP Nexus

**Install. Discover. Personalize. Deploy.**

Tableau de bord Home Assistant généré à partir des pièces, des appareils et de leurs capacités, avec un Studio d’administration, un plan 3D et un assistant vocal.

**État du code : version 0.64.2.** MP Nexus v2 est l’interface principale. Une installation neuve ouvre la v2. La v1 reste disponible dans le Studio. Un projet déjà enregistré qui n’a jamais choisi d’interface reste sur la v1.

Le dépôt GitHub `Micpi/mp-glass` est **public**. L’installation HACS passe par ce dépôt personnalisé. Voir [INSTALL](docs/INSTALL.md).

![Fixture de développement de l’interface classique](tests/browser/light.spec.ts-snapshots/desktop-win32.png)

Cette image montre une fixture de l’interface classique, pas une maison cliente. [Résultats et limites des tests](docs/VALIDATION.md).

## Contenu actuel

- Backend Home Assistant : Config Flow, Options Flow, stockage projet validé, API authentifiée et diagnostics limités aux compteurs.
- Core TypeScript : normalisation, capacités lumière, classification lumière ou carte générique, type d’équipement pour le plan, overrides, registre de cartes et composition déterministe.
- Deux interfaces : **MP Nexus v2** (plan 3D, onglets Accueil, Lumières, Pièces, Multimédia et Plus) et **MP Nexus v1** (en-tête, bandeau et cartes lumière ou génériques).
- **MP Nexus Studio** à deux profondeurs : mode essentiel en trois étapes (Analyser, Pièces, Style), mode expert pour le reste, y compris le choix d’interface. Le Studio crée le dashboard **MP Nexus** à sa première ouverture.
- Français, anglais, allemand, italien et russe. Chaque utilisateur choisit sa langue avec le drapeau du dashboard. Sans choix, MP Nexus suit la langue du profil Home Assistant (français, russe, allemand et italien tels quels ; anglais pour les autres).
- Six presets : Glass Blue, Warm, Dark, Light, OLED et Neutral.
- [MP Spatial](docs/FLOORPLAN.md) : plan 3D, pièces et niveaux, états et commandes. Jusqu’à 8 niveaux par maison et 32 niveaux au total, avec plusieurs maisons sur un plan de masse. Portes, fenêtres, volets, lecteurs, climat et lave-linge apparaissent sur le plan. [Gemini direct](docs/GEMINI_QUICKSTART.md) envoie la page choisie à Google. L’add-on Spatial reste facultatif.
- [Musique](docs/MUSIC_ASSISTANT.md) : Music Assistant, bibliothèque, recherche et file.
- Assistant **Nexus** : les commandes simples restent dans Home Assistant. Le reste part vers le fournisseur configuré, Groq par défaut. Voir [Sécurité](docs/SECURITY.md).
- Scènes, mode kiosque et invités par lien ou QR code.

Les cartes Lovelace dédiées Climate, Cover et TV, le catalogue complet et le mode hybride restent dans la [roadmap](ROADMAP.md). Volets, thermostats et lecteurs se commandent déjà depuis le plan, la page Multimédia de la v2 et la fenêtre Détails. Une installation neuve démarre en brouillon : le Studio peut déployer le dashboard aux autres utilisateurs.

## Installer et créer un premier dashboard

HACS → menu ⋮ → **Dépôts personnalisés** → `https://github.com/Micpi/mp-glass`, type **Intégration** → Ajouter. Rechercher **MP Nexus**, **Télécharger**, puis redémarrer Home Assistant et ajouter l’intégration MP Nexus. En ouvrant **MP Nexus Studio**, le dashboard **MP Nexus** est créé dans la barre latérale. Une installation neuve affiche la v2.

Les versions suivantes apparaissent dans **Paramètres → Mises à jour**. Une copie manuelle du dossier `custom_components/mp_glass` reste possible : [INSTALL](docs/INSTALL.md) et [QUICKSTART](docs/QUICKSTART.md).

Minimum cible HA 2026.6. L’instance de développement est épinglée sur 2026.9.1. Ce n’est pas une compatibilité certifiée pour toutes les versions.

Après installation et redémarrage : ajouter l’intégration, ouvrir le Studio, analyser, enregistrer. Aucun YAML de chantier n’est nécessaire pour ce parcours.

## Créer et modifier ses scènes

Dans MP Nexus v2, ouvrez **Accueil → Gérer les scènes** ou **Plus → Scènes**, puis **Créer une scène** :

1. Donnez-lui un nom et choisissez l’icône de son bouton. L’aperçu montre le résultat sur l’accueil.
2. Sélectionnez les appareils, avec la recherche ou le filtre par pièce. Leurs états actuels servent de point de départ.
3. Réglez l’ambiance souhaitée, puis enregistrez. Le brouillon ne commande aucun appareil.

**Essayer** commande réellement les appareils après confirmation. **Revenir aux réglages d’avant** permet d’annuler l’essai. Les scènes enregistrées sont partagées entre les écrans. Les membres autorisés à commander les appareils peuvent utiliser l’éditeur sans droits d’administrateur ; les comptes en lecture seule ne peuvent pas le modifier.

## Ce qui sort de la maison

Sans clé, le dashboard, le Studio et les commandes Home Assistant restent locaux. Deux fonctions envoient des données hors de l’instance, seulement si une clé est configurée :

- **Nexus** : Groq par défaut (`https://api.groq.com/openai/v1`), modèle `openai/gpt-oss-120b`. Une autre URL compatible OpenAI peut être saisie. Les phrases comprises par Assist restent locales. Sinon, le fournisseur reçoit la consigne, le style, les faits retenus, le contexte des appareils exposés à Assist, les résultats d’outils, et, si l’outil foyer est appelé, les personnes, la météo et la puissance même hors Assist. L’audio de dictée part vers le même fournisseur. La voix « Voix Nexus » envoie le texte à lire au service de lecture Microsoft Edge.
- **Gemini** : la page de plan choisie part vers Google avec la clé des options. Aucune entité ni aucun état Home Assistant n’est joint.

Détail : [SECURITY](docs/SECURITY.md).

## Développement

```sh
npm install
npm run dev
npm test
npm run build
npm run test:e2e
```

`npm run dev` ouvre une fixture locale sur la v2. `/?v1` garde l’interface classique. `/?laundry` montre la carte buanderie. `/?spatial&floors&laundry` ouvre le plan 3D. Pour un vrai serveur HA isolé : `pwsh -File scripts/dev-ha.ps1` avec Docker Engine actif.

### Application de démonstration Windows et macOS

Téléchargez l’application depuis la [dernière release](https://github.com/Micpi/mp-glass/releases/latest). Elle ne nécessite ni Node.js ni le dossier du projet. Le serveur n’est accessible que sur le réseau local.

### Démo permanente sur Synology

La démonstration peut tourner sur un NAS : [Déployer la démo sur Synology](docs/SYNOLOGY.md).

## Documentation

[Architecture](ARCHITECTURE.md) · [Home Graph](DATA_MODEL.md) · [Capabilities](CAPABILITY_MODEL.md) · [Projet](PROJECT_CONFIG.md) · [Roadmap](ROADMAP.md) · [ADR](docs/adr/) · [Cards](docs/CARDS.md) · [Découverte](docs/DISCOVERY.md) · [Intégrateur](docs/INTEGRATOR.md) · [Sécurité](docs/SECURITY.md) · [Développement](docs/DEVELOPMENT.md).
