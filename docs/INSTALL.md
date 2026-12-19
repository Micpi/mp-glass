# Installation

Le dépôt `https://github.com/Micpi/mp-glass` est public. HACS peut l’ajouter comme dépôt personnalisé et proposer les mises à jour des releases GitHub.

## Avec HACS

Faisable depuis l’application Home Assistant.

1. HACS → menu ⋮ en haut à droite → **Dépôts personnalisés**.
2. Dépôt : `https://github.com/Micpi/mp-glass`, type : **Intégration** → **Ajouter**.
3. Rechercher **MP Nexus** dans HACS → **Télécharger** → choisir la dernière version.
4. Redémarrer Home Assistant.
5. Première installation uniquement : Paramètres → Appareils et services → Ajouter une intégration → MP Nexus.
6. Ouvrir **MP Nexus Studio** : à sa première ouverture, il crée le dashboard **MP Nexus** s’il n’existe pas encore. Une installation neuve enregistre l’interface v2.

Si le dashboard n’apparaît pas, le Studio l’indique. On peut aussi l’ajouter depuis Paramètres → Tableaux de bord → Ajouter un tableau de bord → **MP Nexus Dashboard**.

Une installation copiée à la main est reprise telle quelle : HACS remplace les fichiers de `custom_components/mp_glass`. L’intégration, ses options et le projet enregistré sont conservés. Un projet déjà enregistré sans choix d’interface reste sur la v1.

Chaque nouvelle release apparaît dans **Paramètres → Mises à jour**.

## Installation manuelle

1. Ouvrir la [dernière release](https://github.com/Micpi/mp-glass/releases/latest) et télécharger l’archive source, ou utiliser le dossier `custom_components/mp_glass` d’un checkout construit.
2. Copier `custom_components/mp_glass` dans le dossier `custom_components` de Home Assistant. Pour une mise à jour, remplacer le dossier déjà présent, y compris `www/` et `project.schema.json`.
3. Redémarrer Home Assistant, puis ajouter l’intégration MP Nexus.
4. Ouvrir **MP Nexus Studio**.

Navigateurs : Chrome 107, Safari 16 (iOS/iPadOS 16) ou Firefox 104 au minimum. Pour vérifier une tablette, ouvrir `/mp_glass_static/diagnostic.html` ([dépannage](TROUBLESHOOTING.md)).

L’add-on facultatif MP Nexus Spatial n’est pas distribué par HACS : voir [sa documentation](../addons/mp_glass_spatial/DOCS.md).

## Installation de développement

1. `npm ci` puis `npm run build`.
2. Copier `custom_components/mp_glass` dans la configuration HA de test, avec `www/` et `project.schema.json`.
3. Redémarrer HA, puis ajouter l’intégration MP Nexus.
4. Ouvrir le Studio, analyser, corriger les pièces si besoin, enregistrer.

Si le module n’apparaît pas : recharger complètement le navigateur. Une ressource Lovelace ajoutée à la main n’est plus nécessaire.
