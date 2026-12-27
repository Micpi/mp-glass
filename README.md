# MP Nexus

**Install. Discover. Personalize. Deploy.**

Framework de dashboards Home Assistant : configurer une installation, puis déduire son interface à partir des pièces, des appareils et de leurs capacités.

**État : version 0.26.2, installable depuis HACS comme dépôt personnalisé.** Le parcours lumière et le Studio ont été validés sur HA 2026.9.1. Le plan 3D et l’import Gemini sont testés localement ; l’appel Gemini réel reste à valider.

![Aperçu de la fixture desktop](tests/browser/light.spec.ts-snapshots/desktop-win32.png)

Cette image montre une fixture de développement, pas une maison cliente. [Résultats et limites des tests](docs/VALIDATION.md).

## Contenu actuel

- Backend Home Assistant : Config Flow, Options Flow, stockage projet validé, API authentifiée et diagnostics limités aux compteurs.
- Core TypeScript indépendant : normalisation, capacités lumière, classification explicable, overrides, registre de cartes et composition déterministe.
- Frontend : stratégie MP Nexus Dashboard, vue responsive, cartes lumière et lave-linge, détection automatique de plusieurs machines, fallback, editors, et **MP Nexus Studio** à deux profondeurs : mode essentiel en trois étapes (Analyser, Pièces, Style) pour obtenir un dashboard sans rien connaître de Home Assistant, mode expert pour tout régler, sélectionner des équipements en masse, importer/exporter un projet et annuler une modification.
- Français, anglais et russe : chaque utilisateur choisit sa langue avec le petit drapeau du dashboard (à côté de l’horloge sur grand écran, sur la ligne du nom de la maison sur téléphone). Le choix vaut pour le dashboard, le plan 3D et le Studio, sur tous ses appareils ; tant qu’il n’a rien choisi, MP Nexus suit la langue de son profil Home Assistant.
- Six presets : Glass Blue, Warm, Dark, Light, OLED et Neutral. La direction photographique premium et le wizard complet restent au programme.
- [MP Spatial](docs/FLOORPLAN.md) : plan 3D manipulable, pièces/niveaux, états et commandes. Chaque pièce du plan se relie d’un clic à sa pièce Home Assistant et en affiche les équipements ; un équipement déplacé l’est aussi sur le dashboard. Portes, fenêtres et portes-fenêtres se placent sur les murs, avec leurs volets roulants, stores, rideaux et capteurs d’ouverture ; téléviseurs et enceintes se placent dans les pièces : le plan les montre et les commande ([détails](docs/FLOORPLAN.md#portes-fenêtres-volets-et-audio-vidéo)). **Modifier le plan** corrige un niveau enregistré sur son plan d’architecte, gardé sous ses pièces, portes et appareils compris ([détails](docs/FLOORPLAN.md#modifier-le-plan-dun-niveau)). [Gemini direct, sans add-on](docs/GEMINI_QUICKSTART.md) : une clé API dans MP Nexus suffit pour importer PDF/images en brouillons corrigibles. Le worker séparé reste une option avancée.
- [Régler MP Nexus avec Claude](docs/PLAN_3D_MCP.md) : donnez un plan DWG, DXF, PDF ou une image à Claude, ou demandez-lui de meubler, corriger ou habiller la maison actuelle ; il envoie une proposition au Studio, où vous voyez l’avant et l’après, puis acceptez ou refusez. Rien ne change sans votre accord.
- [Musique en quelques touches](docs/MUSIC_ASSISTANT.md) : « Activer la musique » installe et relie Music Assistant, puis Spotify, Deezer, Apple Music, Tidal, Qobuz ou les radios se connectent depuis MP Nexus ; bibliothèque, recherche, vraies pochettes et file complète ensuite.

## Installer et créer un premier dashboard

**Avec HACS (quand le dépôt est public) :** HACS → menu ⋮ → **Dépôts personnalisés** → `https://github.com/Micpi/mp-glass`, type **Intégration** → Ajouter. Rechercher **MP Nexus**, **Télécharger**, puis redémarrer Home Assistant et ajouter l’intégration MP Nexus. En ouvrant **MP Nexus Studio**, le dashboard **MP Nexus** est créé dans la barre latérale. Les versions suivantes apparaissent ensuite dans **Paramètres → Mises à jour**. Le dépôt étant privé actuellement, suivez l’[installation manuelle](docs/INSTALL.md).

Voir [INSTALL](docs/INSTALL.md) et [QUICKSTART](docs/QUICKSTART.md). Minimum cible HA 2026.6 ; instance de développement épinglée sur 2026.9.1. Il ne s'agit pas encore d'une compatibilité certifiée.

Après installation et redémarrage HA : ajouter l'intégration MP Nexus, ouvrir MP Nexus Studio (qui crée le dashboard MP Nexus), analyser, enregistrer. Le module est fourni avec l'intégration. Aucun YAML chantier n'est nécessaire pour ce parcours.

## Créer et modifier ses scènes

Dans MP Nexus v2, ouvrez **Accueil → Gérer les scènes** ou **Plus → Scènes**, puis **Créer une scène** :

1. Donnez-lui un nom et choisissez l’icône de son bouton. L’aperçu montre le résultat sur l’accueil.
2. Sélectionnez les appareils, avec la recherche ou le filtre par pièce. Leurs états actuels servent de point de départ.
3. Réglez l’ambiance souhaitée, puis enregistrez. Le brouillon ne commande aucun appareil.

**Essayer** commande réellement les appareils après confirmation. **Revenir aux réglages d’avant** permet d’annuler l’essai ; abandonner un brouillon essayé restaure aussi ces réglages. Les scènes enregistrées sont partagées entre les écrans et retrouvées après redémarrage. Le menu permet de les modifier, les dupliquer ou les supprimer.

Pour une scène fournie par un autre système, **Personnaliser** crée un bouton MP Nexus lié à son fonctionnement d’origine. Vous pouvez aussi choisir **Définir mes propres réglages** pour construire une ambiance indépendante. La scène d’origine est conservée. Les membres autorisés à commander les appareils peuvent utiliser l’éditeur sans droits d’administrateur ; les comptes en lecture seule ne peuvent pas le modifier.

Après la mise à jour HACS vers 0.29.0, redémarrez Home Assistant puis rechargez le dashboard pour charger le nouveau moteur de scènes.

## Développement

```sh
npm install
npm run dev
npm test
npm run build
npm run test:e2e
```

`npm run dev` ouvre une fixture locale : `/?laundry` montre la carte buanderie, et `/?spatial&floors&laundry` ouvre le plan 3D avec les lave-linge fictifs. Sur ce dernier, choisissez « Sous-sol », puis l’ambiance « Buanderie ». Pour un vrai serveur HA isolé : `pwsh -File scripts/dev-ha.ps1` avec Docker Engine actif. Ne pas confondre ces deux environnements.

### Application de démonstration Windows et macOS

Téléchargez l’application autonome correspondant à votre ordinateur depuis les fichiers de la [dernière release](https://github.com/Micpi/mp-glass/releases/latest), puis ouvrez-la. Elle ne nécessite ni Node.js ni le dossier du projet. Une page de lancement affiche un QR code : scannez-le avec un téléphone ou une tablette connectés au même Wi-Fi pour ouvrir le plan 3D. Le bouton « Arrêter le serveur » ferme la démonstration.

Le serveur est accessible uniquement sur le réseau local. Windows peut afficher SmartScreen pour l’application téléchargée et demander d’autoriser les connexions sur le réseau privé. Sur macOS, les premières versions ne sont pas encore signées par Apple : Gatekeeper peut demander une confirmation au premier lancement.

### Démo permanente sur Synology

MP Nexus peut aussi tourner en continu sur un NAS Synology avec Container Manager. L’image Docker `linux/amd64` et `linux/arm64` est publiée dans GHCR ; le guide explique l’installation, les mises à jour nocturnes et l’accès distant avec un nom de domaine via Cloudflare Tunnel : [Déployer la démo sur Synology](docs/SYNOLOGY.md).

## Documentation

[Architecture](ARCHITECTURE.md) · [Home Graph](DATA_MODEL.md) · [Capabilities](CAPABILITY_MODEL.md) · [Projet](PROJECT_CONFIG.md) · [Roadmap](ROADMAP.md) · [ADR](docs/adr/) · [Cards](docs/CARDS.md) · [Découverte](docs/DISCOVERY.md) · [Intégrateur](docs/INTEGRATOR.md) · [Sécurité](docs/SECURITY.md) · [Développement](docs/DEVELOPMENT.md).

Cartes Climate, Cover et TV/Remote pour les pages du dashboard (volets et lecteurs se commandent aujourd’hui depuis le plan), reconnaissance des portes et fenêtres par Gemini, catalogue complet, templates, hybrid mode et draft/publish restent dans la roadmap. `npm run dev` puis `/?spatial` affiche un exemple fictif du plan 3D.
